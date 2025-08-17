-- Fix database functions security by adding SET search_path = ''
-- This prevents SQL injection through function search path manipulation

-- Update existing functions to be more secure
CREATE OR REPLACE FUNCTION public.create_outstanding_bills_for_last_month()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $$
DECLARE
  last_month_start DATE;
  last_month_end DATE;
  bill_record RECORD;
BEGIN
  -- Calculate last month's date range
  last_month_start := DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')::DATE;
  last_month_end := (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 day')::DATE;
  
  -- Process auto_generated_bills from last month that are unpaid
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
    FROM public.auto_generated_bills agb
    WHERE agb.generation_month >= last_month_start 
      AND agb.generation_month <= last_month_end
      AND agb.status IN ('generated', 'sent')
      AND (agb.total_amount - COALESCE(agb.paid_amount, 0)) > 0
      AND NOT EXISTS (
        SELECT 1 FROM public.outstanding_bills ob 
        WHERE ob.original_bill_id = agb.id AND ob.bill_type = 'auto_generated'
      )
  LOOP
    INSERT INTO public.outstanding_bills (
      society_id, member_id, flat_number, wing_building_no, 
      bill_month, bill_type, original_bill_id, outstanding_amount, due_date
    ) VALUES (
      bill_record.society_id, bill_record.member_id, bill_record.flat_number, 
      bill_record.wing_building_no, bill_record.bill_month, 'auto_generated', 
      bill_record.bill_id, bill_record.outstanding_amount, bill_record.due_date
    );
  END LOOP;

  -- Process maintenance_bills from last month that are unpaid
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
    FROM public.maintenance_bills mb
    LEFT JOIN public.society_members sm ON sm.flat_number = mb.flat_number AND sm.society_id = mb.society_id
    WHERE mb.bill_date >= last_month_start 
      AND mb.bill_date <= last_month_end
      AND mb.status IN ('pending', 'partial')
      AND (mb.amount - COALESCE(mb.paid_amount, 0)) > 0
      AND sm.id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.outstanding_bills ob 
        WHERE ob.original_bill_id = mb.id AND ob.bill_type = 'maintenance'
      )
  LOOP
    INSERT INTO public.outstanding_bills (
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

CREATE OR REPLACE FUNCTION public.sync_maintenance_bills_to_outstanding()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $$
DECLARE
  bill_record RECORD;
  current_month_start DATE;
BEGIN
  -- Get the start of current month
  current_month_start := DATE_TRUNC('month', CURRENT_DATE)::DATE;
  
  -- Process unpaid maintenance_bills from previous months only
  FOR bill_record IN
    SELECT 
      mb.id as bill_id,
      mb.society_id,
      sm.id as member_id,
      mb.flat_number,
      COALESCE(sm.wing_building_no, '') as wing_building_no,
      mb.bill_date as bill_month,
      mb.due_date,
      mb.amount as outstanding_amount,
      mb.month_id
    FROM public.maintenance_bills mb
    LEFT JOIN public.society_members sm ON sm.flat_number = mb.flat_number AND sm.society_id = mb.society_id
    WHERE mb.bill_date < current_month_start -- Only previous months
      AND mb.status IN ('unpaid', 'pending')
      AND mb.amount > 0
      AND sm.id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.outstanding_bills ob 
        WHERE ob.original_bill_id = mb.id AND ob.bill_type = 'maintenance'
      )
  LOOP
    INSERT INTO public.outstanding_bills (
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

CREATE OR REPLACE FUNCTION public.calculate_monthly_interest()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $$
DECLARE
  previous_month_bills RECORD;
  interest_amount NUMERIC DEFAULT 0;
  brought_forward_interest NUMERIC DEFAULT 0;
BEGIN
  -- Only process if this is a new bill being inserted
  IF TG_OP = 'INSERT' THEN
    -- Calculate interest from previous month's unpaid bills
    FOR previous_month_bills IN
      SELECT 
        (amount - COALESCE(paid_amount, 0)) as unpaid_amount,
        COALESCE(interest_on_principal, 0) as interest_on_principal,
        COALESCE(interest_amount_brought_forward, 0) as interest_amount_brought_forward
      FROM public.maintenance_bills 
      WHERE society_id = NEW.society_id 
        AND (member_id = NEW.member_id OR flat_number = NEW.flat_number)
        AND status IN ('unpaid', 'partial')
        AND bill_date < NEW.bill_date
        AND bill_date >= (NEW.bill_date - INTERVAL '2 months')
      ORDER BY bill_date DESC
    LOOP
      -- Calculate 20% interest on unpaid principal amount (convert to monthly rate)
      interest_amount := interest_amount + (previous_month_bills.unpaid_amount * 0.20 / 12);
      
      -- Add any previous interest that was brought forward
      brought_forward_interest := brought_forward_interest + 
        previous_month_bills.interest_on_principal +
        previous_month_bills.interest_amount_brought_forward;
    END LOOP;
    
    -- Update the new bill with calculated interest
    NEW.interest_on_principal := interest_amount;
    NEW.interest_amount_brought_forward := brought_forward_interest;
    NEW.amount := NEW.amount + interest_amount + brought_forward_interest;
    NEW.outstanding_amount := NEW.amount - COALESCE(NEW.paid_amount, 0);
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_bill_payment_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $$
BEGIN
  -- Update outstanding amount
  NEW.outstanding_amount := NEW.amount - COALESCE(NEW.paid_amount, 0);
  
  -- Update status based on payment amount
  NEW.status := CASE 
    WHEN COALESCE(NEW.paid_amount, 0) >= NEW.amount THEN 'paid'
    WHEN COALESCE(NEW.paid_amount, 0) > 0 AND COALESCE(NEW.paid_amount, 0) < NEW.amount THEN 'partial'
    ELSE 'unpaid'
  END;
  
  -- Set resolved date if fully paid
  IF NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status != 'paid') THEN
    NEW.resolved_at := now();
  ELSIF NEW.status != 'paid' THEN
    NEW.resolved_at := NULL;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_maintenance_bill_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $$
BEGIN
  -- If status changed from unpaid to paid, remove from outstanding_bills
  IF OLD.status IN ('unpaid', 'pending') AND NEW.status = 'paid' THEN
    DELETE FROM public.outstanding_bills 
    WHERE original_bill_id = NEW.id AND bill_type = 'maintenance';
  END IF;
  
  -- If status changed from paid to unpaid, and it's from previous month, add to outstanding_bills
  IF OLD.status = 'paid' AND NEW.status IN ('unpaid', 'pending') THEN
    -- Only add if it's from previous months (not current month)
    IF NEW.bill_date < DATE_TRUNC('month', CURRENT_DATE)::DATE THEN
      -- Get member info
      INSERT INTO public.outstanding_bills (
        society_id, member_id, flat_number, wing_building_no, 
        bill_month, bill_type, original_bill_id, outstanding_amount, due_date
      )
      SELECT 
        NEW.society_id,
        sm.id,
        NEW.flat_number,
        COALESCE(sm.wing_building_no, ''),
        NEW.bill_date,
        'maintenance',
        NEW.id,
        NEW.amount,
        NEW.due_date
      FROM public.society_members sm 
      WHERE sm.flat_number = NEW.flat_number AND sm.society_id = NEW.society_id
      AND NOT EXISTS (
        SELECT 1 FROM public.outstanding_bills ob 
        WHERE ob.original_bill_id = NEW.id AND ob.bill_type = 'maintenance'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_outstanding_bills_on_payment()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $$
BEGIN
  -- Update outstanding bills for auto_generated_bills
  IF TG_TABLE_NAME = 'auto_generated_bills' THEN
    UPDATE public.outstanding_bills 
    SET 
      outstanding_amount = NEW.total_amount - COALESCE(NEW.paid_amount, 0),
      status = CASE 
        WHEN NEW.total_amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN 'resolved'
        WHEN NEW.paid_amount > 0 AND NEW.total_amount - COALESCE(NEW.paid_amount, 0) > 0 THEN 'partial'
        ELSE 'pending'
      END,
      resolved_at = CASE 
        WHEN NEW.total_amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN now()
        ELSE NULL
      END,
      updated_at = now()
    WHERE original_bill_id = NEW.id AND bill_type = 'auto_generated';
  END IF;

  -- Update outstanding bills for maintenance_bills
  IF TG_TABLE_NAME = 'maintenance_bills' THEN
    UPDATE public.outstanding_bills 
    SET 
      outstanding_amount = NEW.amount - COALESCE(NEW.paid_amount, 0),
      status = CASE 
        WHEN NEW.amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN 'resolved'
        WHEN NEW.paid_amount > 0 AND NEW.amount - COALESCE(NEW.paid_amount, 0) > 0 THEN 'partial'
        ELSE 'pending'
      END,
      resolved_at = CASE 
        WHEN NEW.amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN now()
        ELSE NULL
      END,
      updated_at = now()
    WHERE original_bill_id = NEW.id AND bill_type = 'maintenance';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_maintenance_bill_payment()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $$
BEGIN
    -- Only process if this is linked to a maintenance bill
    IF NEW.maintenance_bill_id IS NOT NULL THEN
        -- Update the paid amount in maintenance_bills based on finance entries
        UPDATE public.maintenance_bills 
        SET paid_amount = COALESCE((
            SELECT SUM(amount) 
            FROM public.finance_in_out 
            WHERE maintenance_bill_id = NEW.maintenance_bill_id 
            AND status = 'Paid'
            AND category IN ('Sales', 'Services', 'Rent Income', 'Interest', 'Commission', 'Investments', 'Misc. Income')
        ), 0)
        WHERE id = NEW.maintenance_bill_id;
        
        -- Update maintenance bill status based on payment
        UPDATE public.maintenance_bills 
        SET status = CASE 
            WHEN paid_amount >= amount THEN 'paid'
            WHEN paid_amount > 0 THEN 'partial'
            ELSE 'pending'
        END
        WHERE id = NEW.maintenance_bill_id;
    END IF;
    
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_single_primary_account()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $$
BEGIN
  -- If the new/updated account is being set as primary
  IF NEW.is_primary = TRUE THEN
    -- Set all other accounts for this society to non-primary
    UPDATE public.society_bank_accounts 
    SET is_primary = FALSE 
    WHERE society_id = NEW.society_id AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Fix RLS policies to be more restrictive

-- Update emergency_contacts to require authentication
DROP POLICY IF EXISTS "Emergency contacts are publicly readable" ON public.emergency_contacts;

CREATE POLICY "Emergency contacts are readable by authenticated users"
ON public.emergency_contacts
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only admins can modify emergency contacts"
ON public.emergency_contacts
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.auth_users 
    WHERE id = auth.uid() 
    AND role IN ('ADMIN', 'SUPER_ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.auth_users 
    WHERE id = auth.uid() 
    AND role IN ('ADMIN', 'SUPER_ADMIN')
  )
);

-- Update vendor_services to require society membership
DROP POLICY IF EXISTS "Enable read access for all users" ON public.vendor_services;

CREATE POLICY "Members can view vendor services for their society"
ON public.vendor_services
FOR SELECT
TO authenticated
USING (
  society_id IN (
    SELECT society_id 
    FROM public.society_members 
    WHERE auth_user_id = auth.uid()
  )
);

CREATE POLICY "Committee members can manage vendor services"
ON public.vendor_services
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.society_members sm
    WHERE sm.auth_user_id = auth.uid() 
    AND sm.society_id = vendor_services.society_id
    AND sm.member_type IN ('committee', 'sct', 'manager', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.society_members sm
    WHERE sm.auth_user_id = auth.uid() 
    AND sm.society_id = vendor_services.society_id
    AND sm.member_type IN ('committee', 'sct', 'manager', 'admin')
  )
);