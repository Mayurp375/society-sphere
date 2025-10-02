-- Drop the overly permissive policy that allows all admins to access all societies
DROP POLICY IF EXISTS "Admins can manage all societies" ON public.societies;

-- Also drop the generic "Users can access societies in their branch" as it's redundant
-- with the more specific hierarchical policies
DROP POLICY IF EXISTS "Users can access societies in their branch" ON public.societies;

-- The remaining policies ensure proper branch-level access:
-- 1. "Super Admin can manage all societies" - SUPER_ADMINs can access everything
-- 2. "Admin can manage societies in their branch" - ADMINs restricted to their branch
-- 3. "Hierarchical management of societies" - Proper role-based + branch-based access
-- 4. "Hierarchical access to societies" - Proper SELECT access control

-- These existing policies will handle all access correctly with branch restrictions