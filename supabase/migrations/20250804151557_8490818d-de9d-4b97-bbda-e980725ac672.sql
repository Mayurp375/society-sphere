-- Enable RLS on all tables that don't have it
ALTER TABLE public.annual_maintenance_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ownership_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.societies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.society_expense ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_in_out ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fd_details_report ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_report ENABLE ROW LEVEL SECURITY;

-- Drop overly permissive policies
DROP POLICY IF EXISTS "Allow all operations on advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "Allow public read access to branches" ON public.branches;
DROP POLICY IF EXISTS "Allow public insert access to branches" ON public.branches;
DROP POLICY IF EXISTS "Allow public update access to branches" ON public.branches;
DROP POLICY IF EXISTS "Allow public delete access to branches" ON public.branches;
DROP POLICY IF EXISTS "Allow superadmins to manage branches" ON public.branches;
DROP POLICY IF EXISTS "Enable all operations for authenticated users" ON public.contacts;
DROP POLICY IF EXISTS "Users can create bank accounts for societies" ON public.society_bank_accounts;
DROP POLICY IF EXISTS "Users can view bank accounts for their societies" ON public.society_bank_accounts;
DROP POLICY IF EXISTS "Users can update bank accounts for their societies" ON public.society_bank_accounts;
DROP POLICY IF EXISTS "Users can delete bank accounts for their societies" ON public.society_bank_accounts;
DROP POLICY IF EXISTS "Users can create bill settings" ON public.bill_generation_settings;
DROP POLICY IF EXISTS "Users can view bill settings for their societies" ON public.bill_generation_settings;
DROP POLICY IF EXISTS "Users can update bill settings" ON public.bill_generation_settings;
DROP POLICY IF EXISTS "Users can delete bill settings" ON public.bill_generation_settings;

-- Create security definer function to get user's societies
CREATE OR REPLACE FUNCTION public.get_user_societies(user_uuid uuid)
RETURNS TABLE(society_id uuid)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT sm.society_id
  FROM society_members sm
  WHERE sm.auth_user_id = user_uuid;
$$;

-- Create security definer function to check if user is admin/super admin
CREATE OR REPLACE FUNCTION public.is_admin_user(user_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth_users au
    WHERE au.id = user_uuid 
    AND au.role IN ('ADMIN', 'SUPER_ADMIN')
  );
$$;

-- Create security definer function to check if user is committee member
CREATE OR REPLACE FUNCTION public.is_committee_member(user_uuid uuid, target_society_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM society_members sm
    WHERE sm.auth_user_id = user_uuid 
    AND sm.society_id = target_society_id
    AND sm.member_type IN ('committee', 'sct')
  );
$$;

-- Policies for annual_maintenance_contracts
CREATE POLICY "Users can view AMCs for their societies"
ON public.annual_maintenance_contracts FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage AMCs"
ON public.annual_maintenance_contracts FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Policies for events
CREATE POLICY "Users can view events for their societies"
ON public.events FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage events"
ON public.events FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Policies for family_members
CREATE POLICY "Users can view family members for their society"
ON public.family_members FOR SELECT
USING (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE sm.society_id IN (SELECT get_user_societies(auth.uid()))
));

CREATE POLICY "Users can manage their own family members"
ON public.family_members FOR ALL
USING (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE sm.auth_user_id = auth.uid()
))
WITH CHECK (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE sm.auth_user_id = auth.uid()
));

-- Policies for maintenance_requests
CREATE POLICY "Users can view requests for their societies"
ON public.maintenance_requests FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Users can create requests for their societies"
ON public.maintenance_requests FOR INSERT
WITH CHECK (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage all requests"
ON public.maintenance_requests FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Policies for ownership_history
CREATE POLICY "Users can view ownership history for their society"
ON public.ownership_history FOR SELECT
USING (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE sm.society_id IN (SELECT get_user_societies(auth.uid()))
));

CREATE POLICY "Committee members can manage ownership history"
ON public.ownership_history FOR ALL
USING (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE is_committee_member(auth.uid(), sm.society_id)
))
WITH CHECK (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE is_committee_member(auth.uid(), sm.society_id)
));

-- Policies for role_history
CREATE POLICY "Users can view role history for their society"
ON public.role_history FOR SELECT
USING (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE sm.society_id IN (SELECT get_user_societies(auth.uid()))
));

CREATE POLICY "Committee members can manage role history"
ON public.role_history FOR ALL
USING (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE is_committee_member(auth.uid(), sm.society_id)
))
WITH CHECK (society_member_id IN (
  SELECT sm.id 
  FROM society_members sm 
  WHERE is_committee_member(auth.uid(), sm.society_id)
));

-- Policies for societies
CREATE POLICY "Users can view their societies"
ON public.societies FOR SELECT
USING (id IN (SELECT get_user_societies(auth.uid())) OR manager_id = auth.uid());

CREATE POLICY "Admins can manage all societies"
ON public.societies FOR ALL
USING (is_admin_user(auth.uid()))
WITH CHECK (is_admin_user(auth.uid()));

CREATE POLICY "Managers can update their assigned societies"
ON public.societies FOR UPDATE
USING (manager_id = auth.uid())
WITH CHECK (manager_id = auth.uid());

-- Policies for society_expense
CREATE POLICY "Users can view expenses for their societies"
ON public.society_expense FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage society expenses"
ON public.society_expense FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Policies for finance_in_out
CREATE POLICY "Users can view finance records for their societies"
ON public.finance_in_out FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage finance records"
ON public.finance_in_out FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Policies for fd_details_report
CREATE POLICY "Users can view FD details for their societies"
ON public.fd_details_report FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage FD details"
ON public.fd_details_report FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Policies for collection_report
CREATE POLICY "Users can view collection reports for their societies"
ON public.collection_report FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage collection reports"
ON public.collection_report FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Policies for emergency_contacts
CREATE POLICY "Users can view emergency contacts"
ON public.emergency_contacts FOR SELECT
USING (true); -- Emergency contacts should be visible to all authenticated users

CREATE POLICY "Admins can manage emergency contacts"
ON public.emergency_contacts FOR ALL
USING (is_admin_user(auth.uid()))
WITH CHECK (is_admin_user(auth.uid()));

-- Fix overly permissive policies with proper restrictions

-- Improved advertisements policies
CREATE POLICY "Users can view advertisements for their societies"
ON public.advertisements FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage advertisements"
ON public.advertisements FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Improved branches policies (only for admins)
CREATE POLICY "Admins can view all branches"
ON public.branches FOR SELECT
USING (is_admin_user(auth.uid()));

CREATE POLICY "Super admins can manage branches"
ON public.branches FOR ALL
USING (EXISTS (
  SELECT 1 FROM auth_users 
  WHERE id = auth.uid() AND role = 'SUPER_ADMIN'
))
WITH CHECK (EXISTS (
  SELECT 1 FROM auth_users 
  WHERE id = auth.uid() AND role = 'SUPER_ADMIN'
));

-- Improved contacts policies
CREATE POLICY "Users can view society contacts"
ON public.contacts FOR SELECT
USING (
  society_id IS NULL OR 
  society_id IN (SELECT get_user_societies(auth.uid()))
);

CREATE POLICY "Committee members can manage contacts"
ON public.contacts FOR ALL
USING (
  society_id IS NULL AND is_admin_user(auth.uid()) OR
  society_id IN (SELECT society_id FROM get_user_societies(auth.uid()) WHERE is_committee_member(auth.uid(), society_id))
)
WITH CHECK (
  society_id IS NULL AND is_admin_user(auth.uid()) OR
  society_id IN (SELECT society_id FROM get_user_societies(auth.uid()) WHERE is_committee_member(auth.uid(), society_id))
);

-- Improved society_bank_accounts policies
CREATE POLICY "Users can view bank accounts for their societies"
ON public.society_bank_accounts FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage bank accounts"
ON public.society_bank_accounts FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));

-- Improved bill_generation_settings policies
CREATE POLICY "Users can view bill settings for their societies"
ON public.bill_generation_settings FOR SELECT
USING (society_id IN (SELECT get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage bill settings"
ON public.bill_generation_settings FOR ALL
USING (is_committee_member(auth.uid(), society_id))
WITH CHECK (is_committee_member(auth.uid(), society_id));