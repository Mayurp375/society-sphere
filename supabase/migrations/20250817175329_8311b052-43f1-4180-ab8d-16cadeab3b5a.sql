-- Create a security definer function to get current user role
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.auth_users WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Drop and recreate the super admin policy using the security definer function
DROP POLICY IF EXISTS "Super admins can manage auth_users" ON public.auth_users;

CREATE POLICY "Super admins can manage auth_users" 
ON public.auth_users 
FOR ALL 
TO authenticated
USING (public.get_current_user_role() = 'SUPER_ADMIN')
WITH CHECK (public.get_current_user_role() = 'SUPER_ADMIN');