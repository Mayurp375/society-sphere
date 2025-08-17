-- Enable RLS on all remaining tables
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_flat_bill ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_society_bill ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outstanding_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.society_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.society_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

-- Create security definer function for maintenance access
CREATE OR REPLACE FUNCTION public.user_can_access_maintenance(user_uuid uuid, target_society_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.society_members sm
    WHERE sm.auth_user_id = user_uuid 
    AND sm.society_id = target_society_id
    AND sm.member_type IN ('committee', 'sct', 'manager', 'admin')
  );
$$;

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "Admins can update all attendance" ON public.attendance;
DROP POLICY IF EXISTS "Admins can view all attendance" ON public.attendance;
DROP POLICY IF EXISTS "Enable insert for users based on user_id" ON public.attendance;
DROP POLICY IF EXISTS "Users can update their own attendance" ON public.attendance;
DROP POLICY IF EXISTS "Users can view their own attendance" ON public.attendance;

-- Create secure attendance policies
CREATE POLICY "Users can view their own attendance"
ON public.attendance FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own attendance"
ON public.attendance FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own attendance"
ON public.attendance FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all attendance"
ON public.attendance FOR SELECT
USING (public.is_admin_user(auth.uid()));

CREATE POLICY "Admins can update all attendance"
ON public.attendance FOR UPDATE
USING (public.is_admin_user(auth.uid()));

-- Society members policies
CREATE POLICY "Users can view society members in their societies"
ON public.society_members FOR SELECT
USING (society_id IN (SELECT public.get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage society members"
ON public.society_members FOR ALL
USING (public.is_committee_member(auth.uid(), society_id))
WITH CHECK (public.is_committee_member(auth.uid(), society_id));

CREATE POLICY "Users can update their own profile"
ON public.society_members FOR UPDATE
USING (auth_user_id = auth.uid());

-- Society charges policies  
CREATE POLICY "Users can view charges for their societies"
ON public.society_charges FOR SELECT
USING (society_id IN (SELECT public.get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage charges"
ON public.society_charges FOR ALL
USING (public.is_committee_member(auth.uid(), society_id))
WITH CHECK (public.is_committee_member(auth.uid(), society_id));

-- Tickets policies
CREATE POLICY "Users can view tickets for their societies"
ON public.tickets FOR SELECT
USING (society_id IN (SELECT public.get_user_societies(auth.uid())) OR assigned_to = auth.uid() OR created_by = auth.uid());

CREATE POLICY "Users can create tickets for their societies" 
ON public.tickets FOR INSERT
WITH CHECK (society_id IN (SELECT public.get_user_societies(auth.uid())));

CREATE POLICY "Users can update tickets they created or are assigned to"
ON public.tickets FOR UPDATE
USING (created_by = auth.uid() OR assigned_to = auth.uid() OR public.is_committee_member(auth.uid(), society_id));

CREATE POLICY "Committee members can manage all tickets"
ON public.tickets FOR ALL
USING (public.is_committee_member(auth.uid(), society_id))
WITH CHECK (public.is_committee_member(auth.uid(), society_id));

-- Subscription payments policies
CREATE POLICY "Users can view subscription payments for their societies"
ON public.subscription_payments FOR SELECT  
USING (society_id IN (SELECT public.get_user_societies(auth.uid())));

CREATE POLICY "Committee members can manage subscription payments"
ON public.subscription_payments FOR ALL
USING (public.is_committee_member(auth.uid(), society_id))
WITH CHECK (public.is_committee_member(auth.uid(), society_id));