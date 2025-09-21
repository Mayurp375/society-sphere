-- Update RLS policies for societies table to follow hierarchical structure
DROP POLICY IF EXISTS "Admins can manage societies" ON public.societies;
DROP POLICY IF EXISTS "Managers can view their societies" ON public.societies;
DROP POLICY IF EXISTS "Users can view societies they belong to" ON public.societies;

CREATE POLICY "Hierarchical access to societies" ON public.societies
FOR SELECT USING (
  -- Superadmin can see all societies
  get_user_role(auth.uid()) = 'SUPER_ADMIN' OR
  -- Admin can see societies in their branch
  (get_user_role(auth.uid()) = 'ADMIN' AND branch_id = get_user_branch_id(auth.uid())) OR
  -- Manager can see societies they manage
  (get_user_role(auth.uid()) = 'MANAGER' AND manager_id = auth.uid()) OR
  -- Society members can see their society
  id IN (SELECT society_id FROM public.society_members WHERE auth_user_id = auth.uid())
);

CREATE POLICY "Hierarchical management of societies" ON public.societies
FOR ALL USING (
  -- Superadmin can manage all societies
  get_user_role(auth.uid()) = 'SUPER_ADMIN' OR
  -- Admin can manage societies in their branch
  (get_user_role(auth.uid()) = 'ADMIN' AND branch_id = get_user_branch_id(auth.uid())) OR
  -- Manager can manage societies they are assigned to (up to 4)
  (get_user_role(auth.uid()) = 'MANAGER' AND manager_id = auth.uid())
) WITH CHECK (
  -- Same conditions for inserts/updates
  get_user_role(auth.uid()) = 'SUPER_ADMIN' OR
  (get_user_role(auth.uid()) = 'ADMIN' AND branch_id = get_user_branch_id(auth.uid())) OR
  (get_user_role(auth.uid()) = 'MANAGER' AND manager_id = auth.uid())
);

-- Update RLS policies for society_members table
DROP POLICY IF EXISTS "Committee members can manage society members" ON public.society_members;
DROP POLICY IF EXISTS "Users can view members of their societies" ON public.society_members;
DROP POLICY IF EXISTS "Users can view their own member record" ON public.society_members;

CREATE POLICY "Hierarchical access to society members" ON public.society_members
FOR SELECT USING (
  user_can_access_society(auth.uid(), society_id)
);

CREATE POLICY "Hierarchical management of society members" ON public.society_members
FOR ALL USING (
  user_can_manage_society(auth.uid(), society_id)
) WITH CHECK (
  user_can_manage_society(auth.uid(), society_id)
);