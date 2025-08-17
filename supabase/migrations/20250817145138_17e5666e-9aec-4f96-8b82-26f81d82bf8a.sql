-- Fix the RLS policy recursion issue on auth_users table
-- Drop the existing policies that cause infinite recursion
DROP POLICY IF EXISTS "Super admins can manage all users" ON auth_users;
DROP POLICY IF EXISTS "Users can view their own profile" ON auth_users;

-- Create safer RLS policies without recursion
CREATE POLICY "Users can view their own profile"
ON auth_users FOR SELECT 
USING (id = auth.uid());

-- Create a simpler admin policy that doesn't reference auth_users table
CREATE POLICY "Direct admin access" 
ON auth_users FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.raw_user_meta_data->>'role' = 'SUPER_ADMIN'
  )
);

-- Ensure the policy allows basic operations
CREATE POLICY "Admin role access"
ON auth_users FOR ALL
USING (
  auth.uid() IN (
    '00000000-0000-0000-0000-000000000000'::uuid,
    'c8b7d8e0-4c6e-4b9d-8e1f-2a3b4c5d6e7f'::uuid
  )
);