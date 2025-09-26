-- Fix remaining function search paths for security
ALTER FUNCTION public.update_timestamp_column() SET search_path = 'public';
ALTER FUNCTION public.hash_password(text) SET search_path = 'public';

-- Enable RLS on existing tables that are missing it (check each table exists first)
DO $$
BEGIN
    -- Only enable RLS if table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'security_audit_log') THEN
        ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;
        
        -- Create policy for security_audit_log
        DROP POLICY IF EXISTS "Users can access their branch data" ON public.security_audit_log;
        CREATE POLICY "Users can access their branch data" ON public.security_audit_log
        FOR ALL USING (
          get_current_user_role() = 'SUPER_ADMIN' OR
          user_id = auth.uid()
        ) WITH CHECK (
          get_current_user_role() = 'SUPER_ADMIN' OR
          user_id = auth.uid()
        );
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'society_bank_accounts') THEN
        ALTER TABLE public.society_bank_accounts ENABLE ROW LEVEL SECURITY;
        
        -- Create policy for society_bank_accounts
        DROP POLICY IF EXISTS "Users can manage bank accounts in their branch" ON public.society_bank_accounts;
        CREATE POLICY "Users can manage bank accounts in their branch" ON public.society_bank_accounts
        FOR ALL USING (
          get_current_user_role() = 'SUPER_ADMIN' OR
          society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          )
        ) WITH CHECK (
          get_current_user_role() = 'SUPER_ADMIN' OR
          society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          )
        );
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'timesheets') THEN
        ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
        
        -- Create policy for timesheets
        DROP POLICY IF EXISTS "Users can manage timesheets in their branch" ON public.timesheets;
        CREATE POLICY "Users can manage timesheets in their branch" ON public.timesheets
        FOR ALL USING (
          get_current_user_role() = 'SUPER_ADMIN' OR
          user_id = auth.uid() OR
          get_user_branch_id(user_id) = get_user_branch_id(auth.uid())
        ) WITH CHECK (
          get_current_user_role() = 'SUPER_ADMIN' OR
          user_id = auth.uid() OR
          get_user_branch_id(user_id) = get_user_branch_id(auth.uid())
        );
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tickets') THEN
        ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
        
        -- Create policy for tickets
        DROP POLICY IF EXISTS "Users can manage tickets in their branch" ON public.tickets;
        CREATE POLICY "Users can manage tickets in their branch" ON public.tickets
        FOR ALL USING (
          get_current_user_role() = 'SUPER_ADMIN' OR
          created_by = auth.uid() OR
          (society_id IS NOT NULL AND society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          ))
        ) WITH CHECK (
          get_current_user_role() = 'SUPER_ADMIN' OR
          created_by = auth.uid() OR
          (society_id IS NOT NULL AND society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          ))
        );
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'transactions') THEN
        ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
        
        -- Create policy for transactions
        DROP POLICY IF EXISTS "Users can manage transactions in their branch" ON public.transactions;
        CREATE POLICY "Users can manage transactions in their branch" ON public.transactions
        FOR ALL USING (
          get_current_user_role() = 'SUPER_ADMIN' OR
          society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          )
        ) WITH CHECK (
          get_current_user_role() = 'SUPER_ADMIN' OR
          society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          )
        );
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'vendor_services') THEN
        ALTER TABLE public.vendor_services ENABLE ROW LEVEL SECURITY;
        
        -- Create policy for vendor_services
        DROP POLICY IF EXISTS "Users can manage vendor services in their branch" ON public.vendor_services;
        CREATE POLICY "Users can manage vendor services in their branch" ON public.vendor_services
        FOR ALL USING (
          get_current_user_role() = 'SUPER_ADMIN' OR
          society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          )
        ) WITH CHECK (
          get_current_user_role() = 'SUPER_ADMIN' OR
          society_id IN (
            SELECT id FROM public.societies 
            WHERE branch_id = get_user_branch_id(auth.uid())
          )
        );
    END IF;
END $$;