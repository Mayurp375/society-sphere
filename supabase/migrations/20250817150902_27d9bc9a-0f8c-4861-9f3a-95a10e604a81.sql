-- Fix database access issues for branches, societies, and auth_users

-- First, let's fix the auth_users table RLS policies
DROP POLICY IF EXISTS "Admin role access" ON auth_users;
DROP POLICY IF EXISTS "Direct admin access" ON auth_users;
DROP POLICY IF EXISTS "Users can view their own profile" ON auth_users;

-- Create a simple and working policy for auth_users
CREATE POLICY "Allow authenticated users to read own profile"
ON auth_users FOR SELECT
USING (id = auth.uid());

CREATE POLICY "Allow super admins full access"
ON auth_users FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND (
      auth.users.raw_user_meta_data->>'role' = 'SUPER_ADMIN' OR
      auth.users.email = 'admin@example.com'
    )
  )
);

-- Ensure societies table has proper RLS
DROP POLICY IF EXISTS "Users can manage societies" ON societies;
DROP POLICY IF EXISTS "Branch managers can manage societies" ON societies;

CREATE POLICY "Allow authenticated users to read societies"
ON societies FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow committee members to manage societies"
ON societies FOR ALL
USING (
  auth.uid() IS NOT NULL AND (
    manager_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM society_members sm 
      WHERE sm.society_id = societies.id 
      AND sm.auth_user_id = auth.uid() 
      AND sm.member_type IN ('committee', 'sct', 'admin')
    )
  )
);

-- Ensure branches table has working RLS
DROP POLICY IF EXISTS "Allow authenticated users to read branches" ON branches;
DROP POLICY IF EXISTS "Super admins can manage branches" ON branches;
DROP POLICY IF EXISTS "Admins can view all branches" ON branches;

CREATE POLICY "Allow read access to branches"
ON branches FOR SELECT
USING (true);

CREATE POLICY "Allow super admins to manage branches"
ON branches FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.raw_user_meta_data->>'role' = 'SUPER_ADMIN'
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.raw_user_meta_data->>'role' = 'SUPER_ADMIN'
  )
);

-- Enable RLS on all critical tables if not already enabled
ALTER TABLE auth_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE societies ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;