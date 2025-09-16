-- Drop the problematic policies on auth_users table
DROP POLICY IF EXISTS "Super admins can manage auth_users" ON public.auth_users;
DROP POLICY IF EXISTS "Users can read their own profile and others for dropdowns" ON public.auth_users;

-- Create new, non-recursive policies for auth_users
CREATE POLICY "Super admins can manage auth_users" 
ON public.auth_users 
FOR ALL 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.auth_users au2 
    WHERE au2.id = auth.uid() 
    AND au2.role = 'SUPER_ADMIN'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.auth_users au2 
    WHERE au2.id = auth.uid() 
    AND au2.role = 'SUPER_ADMIN'
  )
);

-- Create a simpler policy for reading users that avoids recursion
CREATE POLICY "Users can read auth_users for dropdowns" 
ON public.auth_users 
FOR SELECT 
TO authenticated
USING (
  -- Allow users to read their own profile
  id = auth.uid() 
  OR 
  -- Allow authenticated users to read other users for dropdowns (managers, etc.)
  auth.uid() IS NOT NULL
);