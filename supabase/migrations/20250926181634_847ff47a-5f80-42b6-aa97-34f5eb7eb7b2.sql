-- Comprehensive branch-based data isolation for all users except SUPER_ADMIN

-- Update auth_users RLS policies to enforce branch isolation
DROP POLICY IF EXISTS "Users can read auth_users for dropdowns" ON public.auth_users;

CREATE POLICY "Users can read auth_users from their branch" ON public.auth_users
FOR SELECT USING (
  get_current_user_role() = 'SUPER_ADMIN' OR 
  branch_id = get_user_branch_id(auth.uid()) OR
  id = auth.uid()
);

-- Update societies RLS policies to enforce branch isolation
DROP POLICY IF EXISTS "Committee members can manage advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "Users can view advertisements for their societies" ON public.advertisements;
DROP POLICY IF EXISTS "Users can view advertisements from their society" ON public.advertisements;

CREATE POLICY "Users can manage advertisements in their branch" ON public.advertisements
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

-- Update annual_maintenance_contracts for branch isolation
DROP POLICY IF EXISTS "Committee members can manage AMCs" ON public.annual_maintenance_contracts;
DROP POLICY IF EXISTS "Users can view AMCs for their societies" ON public.annual_maintenance_contracts;

CREATE POLICY "Users can manage AMCs in their branch" ON public.annual_maintenance_contracts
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

-- Update events for branch isolation
DROP POLICY IF EXISTS "Committee members can manage events" ON public.events;
DROP POLICY IF EXISTS "Users can view events for their societies" ON public.events;

CREATE POLICY "Users can manage events in their branch" ON public.events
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

-- Update maintenance_requests for branch isolation
DROP POLICY IF EXISTS "Committee members can manage all requests" ON public.maintenance_requests;
DROP POLICY IF EXISTS "Users can create requests for their societies" ON public.maintenance_requests;
DROP POLICY IF EXISTS "Users can view requests for their societies" ON public.maintenance_requests;

CREATE POLICY "Users can manage maintenance requests in their branch" ON public.maintenance_requests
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

-- Update finance_in_out for branch isolation
DROP POLICY IF EXISTS "Committee members can manage finance records" ON public.finance_in_out;
DROP POLICY IF EXISTS "Users can view finance records for their societies" ON public.finance_in_out;

CREATE POLICY "Users can manage finance records in their branch" ON public.finance_in_out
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

-- Update collection_report for branch isolation
DROP POLICY IF EXISTS "Committee members can manage collection reports" ON public.collection_report;
DROP POLICY IF EXISTS "Users can view collection reports for their societies" ON public.collection_report;

CREATE POLICY "Users can manage collection reports in their branch" ON public.collection_report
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

-- Update fd_details_report for branch isolation
DROP POLICY IF EXISTS "Committee members can manage FD details" ON public.fd_details_report;
DROP POLICY IF EXISTS "Users can view FD details for their societies" ON public.fd_details_report;

CREATE POLICY "Users can manage FD details in their branch" ON public.fd_details_report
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

-- Update contacts for branch isolation
DROP POLICY IF EXISTS "Admins can manage all contacts" ON public.contacts;
DROP POLICY IF EXISTS "Committee members can manage contacts" ON public.contacts;
DROP POLICY IF EXISTS "Users can view society contacts" ON public.contacts;
DROP POLICY IF EXISTS "Users can view their society contacts" ON public.contacts;

CREATE POLICY "Users can manage contacts in their branch" ON public.contacts
FOR ALL USING (
  get_current_user_role() = 'SUPER_ADMIN' OR
  society_id IS NULL OR
  society_id IN (
    SELECT id FROM public.societies 
    WHERE branch_id = get_user_branch_id(auth.uid())
  )
) WITH CHECK (
  get_current_user_role() = 'SUPER_ADMIN' OR
  society_id IS NULL OR
  society_id IN (
    SELECT id FROM public.societies 
    WHERE branch_id = get_user_branch_id(auth.uid())
  )
);

-- Enable RLS on societies table if not already enabled
ALTER TABLE public.societies ENABLE ROW LEVEL SECURITY;

-- Update societies RLS to enforce branch isolation
DROP POLICY IF EXISTS "Users can view societies" ON public.societies;
DROP POLICY IF EXISTS "Users can manage societies" ON public.societies;

CREATE POLICY "Users can access societies in their branch" ON public.societies
FOR ALL USING (
  get_current_user_role() = 'SUPER_ADMIN' OR
  branch_id = get_user_branch_id(auth.uid())
) WITH CHECK (
  get_current_user_role() = 'SUPER_ADMIN' OR
  branch_id = get_user_branch_id(auth.uid())
);