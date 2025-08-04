-- Enable RLS on auth_users table
ALTER TABLE public.auth_users ENABLE ROW LEVEL SECURITY;

-- Create policies for auth_users (drop existing ones first if they exist)
DROP POLICY IF EXISTS "Users can view their own profile" ON public.auth_users;
DROP POLICY IF EXISTS "Super admins can manage all users" ON public.auth_users;

CREATE POLICY "Users can view their own profile"
ON public.auth_users FOR SELECT
USING (id = auth.uid());

CREATE POLICY "Super admins can manage all users"
ON public.auth_users FOR ALL
USING (EXISTS (
    SELECT 1 FROM auth_users 
    WHERE id = auth.uid() AND role = 'SUPER_ADMIN'
))
WITH CHECK (EXISTS (
    SELECT 1 FROM auth_users 
    WHERE id = auth.uid() AND role = 'SUPER_ADMIN'
));

-- Fix database functions by adding proper search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_member_data(user_id uuid)
RETURNS TABLE(society_id uuid, member_type text, flat_number text, status text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT 
    society_id,
    member_type,
    flat_number,
    status
  FROM public.society_members
  WHERE auth_user_id = user_id
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.check_max_accounts_per_society()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.society_bank_accounts WHERE society_id = NEW.society_id) >= 4 THEN
    RAISE EXCEPTION 'Cannot add more than 4 bank accounts per society';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_societies(user_uuid uuid)
RETURNS TABLE(society_id uuid)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT sm.society_id
  FROM public.society_members sm
  WHERE sm.auth_user_id = user_uuid;
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user(user_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.auth_users au
    WHERE au.id = user_uuid 
    AND au.role IN ('ADMIN', 'SUPER_ADMIN')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_committee_member(user_uuid uuid, target_society_id uuid)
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
    AND sm.member_type IN ('committee', 'sct')
  );
$$;