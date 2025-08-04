-- Enable RLS on the remaining tables that have policies but RLS disabled
-- Check if RLS is already enabled before trying to enable it
DO $$
BEGIN
    -- Enable RLS on tables where it's not already enabled
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE c.relname = 'auth_users' AND n.nspname = 'public' AND c.relrowsecurity = true
    ) THEN
        ALTER TABLE public.auth_users ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- Add missing RLS policies for auth_users
CREATE POLICY IF NOT EXISTS "Users can view their own profile"
ON public.auth_users FOR SELECT
USING (id = auth.uid());

CREATE POLICY IF NOT EXISTS "Super admins can manage all users"
ON public.auth_users FOR ALL
USING (EXISTS (
    SELECT 1 FROM auth_users 
    WHERE id = auth.uid() AND role = 'SUPER_ADMIN'
))
WITH CHECK (EXISTS (
    SELECT 1 FROM auth_users 
    WHERE id = auth.uid() AND role = 'SUPER_ADMIN'
));

-- Fix database functions by adding proper search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_member_data(user_id uuid)
RETURNS TABLE(society_id uuid, member_type text, flat_number text, status text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    society_id,
    member_type,
    flat_number,
    status
  FROM society_members
  WHERE auth_user_id = user_id
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.check_max_accounts_per_society()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM society_bank_accounts WHERE society_id = NEW.society_id) >= 4 THEN
    RAISE EXCEPTION 'Cannot add more than 4 bank accounts per society';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_society_expense(p_society_id uuid, p_amount numeric, p_description text, p_transaction_date date, p_payment_method text, p_reference_number text, p_created_by uuid, p_metadata jsonb DEFAULT '{}'::jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    transaction_id UUID;
BEGIN
    INSERT INTO transactions (
        society_id,
        amount,
        type,
        description,
        category,
        transaction_date,
        payment_method,
        reference_number,
        created_by,
        metadata
    ) VALUES (
        p_society_id,
        p_amount,
        'expense',
        p_description,
        'society_expense',
        p_transaction_date,
        p_payment_method,
        p_reference_number,
        p_created_by,
        p_metadata
    )
    RETURNING id INTO transaction_id;
    
    RETURN transaction_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_collection(p_society_id uuid, p_amount numeric, p_description text, p_transaction_date date, p_payment_method text, p_reference_number text, p_created_by uuid, p_flat_number text DEFAULT NULL::text, p_member_name text DEFAULT NULL::text, p_metadata jsonb DEFAULT '{}'::jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    transaction_id UUID;
    enriched_metadata JSONB;
BEGIN
    enriched_metadata = p_metadata || jsonb_build_object(
        'flat_number', p_flat_number,
        'member_name', p_member_name
    );
    
    INSERT INTO transactions (
        society_id,
        amount,
        type,
        description,
        category,
        transaction_date,
        payment_method,
        reference_number,
        created_by,
        metadata
    ) VALUES (
        p_society_id,
        p_amount,
        'income',
        p_description,
        'collection',
        p_transaction_date,
        p_payment_method,
        p_reference_number,
        p_created_by,
        enriched_metadata
    )
    RETURNING id INTO transaction_id;
    
    RETURN transaction_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_fixed_deposit(p_society_id uuid, p_amount numeric, p_description text, p_transaction_date date, p_created_by uuid, p_bank_name text, p_account_number text, p_interest_rate numeric, p_maturity_date date, p_reference_number text DEFAULT NULL::text, p_metadata jsonb DEFAULT '{}'::jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    transaction_id UUID;
    enriched_metadata JSONB;
BEGIN
    enriched_metadata = p_metadata || jsonb_build_object(
        'bank_name', p_bank_name,
        'account_number', p_account_number,
        'interest_rate', p_interest_rate,
        'maturity_date', p_maturity_date
    );
    
    INSERT INTO transactions (
        society_id,
        amount,
        type,
        description,
        category,
        transaction_date,
        reference_number,
        created_by,
        metadata
    ) VALUES (
        p_society_id,
        p_amount,
        'expense',
        p_description,
        'fixed_deposit',
        p_transaction_date,
        p_reference_number,
        p_created_by,
        enriched_metadata
    )
    RETURNING id INTO transaction_id;
    
    RETURN transaction_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_outstanding_bills_for_last_month()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  last_month_start DATE;
  last_month_end DATE;
  bill_record RECORD;
BEGIN
  last_month_start := DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')::DATE;
  last_month_end := (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 day')::DATE;
  
  FOR bill_record IN
    SELECT 
      agb.id as bill_id,
      agb.society_id,
      agb.member_id,
      agb.flat_number,
      agb.wing_building_no,
      agb.generation_month as bill_month,
      agb.due_date,
      (agb.total_amount - COALESCE(agb.paid_amount, 0)) as outstanding_amount
    FROM auto_generated_bills agb
    WHERE agb.generation_month >= last_month_start 
      AND agb.generation_month <= last_month_end
      AND agb.status IN ('generated', 'sent')
      AND (agb.total_amount - COALESCE(agb.paid_amount, 0)) > 0
      AND NOT EXISTS (
        SELECT 1 FROM outstanding_bills ob 
        WHERE ob.original_bill_id = agb.id AND ob.bill_type = 'auto_generated'
      )
  LOOP
    INSERT INTO outstanding_bills (
      society_id, member_id, flat_number, wing_building_no, 
      bill_month, bill_type, original_bill_id, outstanding_amount, due_date
    ) VALUES (
      bill_record.society_id, bill_record.member_id, bill_record.flat_number, 
      bill_record.wing_building_no, bill_record.bill_month, 'auto_generated', 
      bill_record.bill_id, bill_record.outstanding_amount, bill_record.due_date
    );
  END LOOP;

  FOR bill_record IN
    SELECT 
      mb.id as bill_id,
      mb.society_id,
      sm.id as member_id,
      mb.flat_number,
      '' as wing_building_no,
      mb.bill_date as bill_month,
      mb.due_date,
      (mb.amount - COALESCE(mb.paid_amount, 0)) as outstanding_amount
    FROM maintenance_bills mb
    LEFT JOIN society_members sm ON sm.flat_number = mb.flat_number AND sm.society_id = mb.society_id
    WHERE mb.bill_date >= last_month_start 
      AND mb.bill_date <= last_month_end
      AND mb.status IN ('pending', 'partial')
      AND (mb.amount - COALESCE(mb.paid_amount, 0)) > 0
      AND sm.id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM outstanding_bills ob 
        WHERE ob.original_bill_id = mb.id AND ob.bill_type = 'maintenance'
      )
  LOOP
    INSERT INTO outstanding_bills (
      society_id, member_id, flat_number, wing_building_no, 
      bill_month, bill_type, original_bill_id, outstanding_amount, due_date
    ) VALUES (
      bill_record.society_id, bill_record.member_id, bill_record.flat_number, 
      bill_record.wing_building_no, bill_record.bill_month, 'maintenance', 
      bill_record.bill_id, bill_record.outstanding_amount, bill_record.due_date
    );
  END LOOP;

END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_societies(user_uuid uuid)
RETURNS TABLE(society_id uuid)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT sm.society_id
  FROM society_members sm
  WHERE sm.auth_user_id = user_uuid;
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user(user_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth_users au
    WHERE au.id = user_uuid 
    AND au.role IN ('ADMIN', 'SUPER_ADMIN')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_committee_member(user_uuid uuid, target_society_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM society_members sm
    WHERE sm.auth_user_id = user_uuid 
    AND sm.society_id = target_society_id
    AND sm.member_type IN ('committee', 'sct')
  );
$$;