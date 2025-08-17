-- Fix missing tables and RLS policies for data access

-- Create missing society_charges table if it doesn't exist
CREATE TABLE IF NOT EXISTS society_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id UUID NOT NULL,
  charge_name TEXT NOT NULL,
  charge_type TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  calculation_basis TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on society_charges
ALTER TABLE society_charges ENABLE ROW LEVEL SECURITY;

-- Create policies for society_charges
CREATE POLICY "Users can view society charges"
ON society_charges FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Committee members can manage society charges"
ON society_charges FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM society_members sm 
    WHERE sm.society_id = society_charges.society_id 
    AND sm.auth_user_id = auth.uid() 
    AND sm.member_type IN ('committee', 'sct', 'admin')
  )
);

-- Fix notifications table RLS to stop referencing auth.users table
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Admins can manage all notifications" ON notifications;

CREATE POLICY "Users can view notifications for their ID"
ON notifications FOR SELECT
USING (
  user_id = auth.uid() OR 
  auth.uid() = ANY(target_users)
);

CREATE POLICY "Users can update their notifications"
ON notifications FOR UPDATE
USING (
  user_id = auth.uid() OR 
  auth.uid() = ANY(target_users)
);

CREATE POLICY "Super admins can manage notifications"
ON notifications FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth_users au 
    WHERE au.id = auth.uid() 
    AND au.role = 'SUPER_ADMIN'
  )
);

-- Fix auth_users policies to be more permissive for authenticated users
DROP POLICY IF EXISTS "Allow authenticated users to read own profile" ON auth_users;
DROP POLICY IF EXISTS "Allow super admins full access" ON auth_users;

CREATE POLICY "Users can read their own profile and others for dropdowns"
ON auth_users FOR SELECT
USING (
  id = auth.uid() OR 
  auth.uid() IS NOT NULL
);

CREATE POLICY "Super admins can manage auth_users"
ON auth_users FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth_users au 
    WHERE au.id = auth.uid() 
    AND au.role = 'SUPER_ADMIN'
  )
);

-- Create some sample data if tables are empty
INSERT INTO societies (id, name, address, registration_no, status, branch_id)
SELECT 
  gen_random_uuid(),
  'Sample Society ' || generate_series,
  'Sample Address ' || generate_series,
  'REG' || LPAD(generate_series::text, 6, '0'),
  'active',
  1
FROM generate_series(1, 3)
WHERE NOT EXISTS (SELECT 1 FROM societies LIMIT 1);

-- Add some sample society members
INSERT INTO society_members (
  society_id, 
  flat_number, 
  flat_owner_name,
  email,
  phone,
  member_type,
  status
)
SELECT 
  s.id,
  'A' || generate_series,
  'Owner ' || generate_series,
  'owner' || generate_series || '@example.com',
  '9876543' || LPAD(generate_series::text, 3, '0'),
  'member',
  'active'
FROM societies s
CROSS JOIN generate_series(1, 2)
WHERE NOT EXISTS (SELECT 1 FROM society_members LIMIT 1);