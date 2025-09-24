-- Enable RLS on societies table and add branch-based policies
ALTER TABLE public.societies ENABLE ROW LEVEL SECURITY;

-- Super Admin can see all societies
CREATE POLICY "Super Admin can manage all societies" 
ON public.societies 
FOR ALL 
USING (get_current_user_role() = 'SUPER_ADMIN');

-- Admin can only see societies from their branch
CREATE POLICY "Admin can manage societies in their branch" 
ON public.societies 
FOR ALL 
USING (
  get_current_user_role() = 'ADMIN' 
  AND branch_id = get_user_branch_id(auth.uid())
)
WITH CHECK (
  get_current_user_role() = 'ADMIN' 
  AND branch_id = get_user_branch_id(auth.uid())
);

-- Manager can only see societies they manage and from their branch
CREATE POLICY "Manager can view their assigned societies" 
ON public.societies 
FOR SELECT 
USING (
  get_current_user_role() = 'MANAGER' 
  AND (manager_id = auth.uid() OR branch_id = get_user_branch_id(auth.uid()))
);

-- Society members can view their own society
CREATE POLICY "Society members can view their society" 
ON public.societies 
FOR SELECT 
USING (
  id IN (SELECT society_id FROM public.society_members WHERE auth_user_id = auth.uid())
);

-- Enable RLS on society_members table and add branch-based policies  
ALTER TABLE public.society_members ENABLE ROW LEVEL SECURITY;

-- Super Admin can see all society members
CREATE POLICY "Super Admin can manage all society members" 
ON public.society_members 
FOR ALL 
USING (get_current_user_role() = 'SUPER_ADMIN');

-- Admin can only see society members from their branch societies
CREATE POLICY "Admin can manage society members in their branch" 
ON public.society_members 
FOR ALL 
USING (
  get_current_user_role() = 'ADMIN' 
  AND society_id IN (
    SELECT id FROM public.societies 
    WHERE branch_id = get_user_branch_id(auth.uid())
  )
)
WITH CHECK (
  get_current_user_role() = 'ADMIN' 
  AND society_id IN (
    SELECT id FROM public.societies 
    WHERE branch_id = get_user_branch_id(auth.uid())
  )
);

-- Manager can only see society members from societies they manage
CREATE POLICY "Manager can manage their society members" 
ON public.society_members 
FOR ALL 
USING (
  get_current_user_role() = 'MANAGER' 
  AND society_id IN (
    SELECT id FROM public.societies WHERE manager_id = auth.uid()
  )
)
WITH CHECK (
  get_current_user_role() = 'MANAGER' 
  AND society_id IN (
    SELECT id FROM public.societies WHERE manager_id = auth.uid()
  )
);

-- Society members can manage their own profile
CREATE POLICY "Society members can view and update themselves" 
ON public.society_members 
FOR ALL 
USING (auth_user_id = auth.uid())
WITH CHECK (auth_user_id = auth.uid());