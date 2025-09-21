-- Create helper functions for the hierarchical structure
CREATE OR REPLACE FUNCTION public.get_user_branch_id(user_uuid uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT branch_id FROM public.auth_users WHERE id = user_uuid;
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(user_uuid uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.auth_users WHERE id = user_uuid;
$$;

CREATE OR REPLACE FUNCTION public.get_user_managed_societies(user_uuid uuid)
RETURNS TABLE(society_id uuid)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id as society_id FROM public.societies WHERE manager_id = user_uuid;
$$;

CREATE OR REPLACE FUNCTION public.get_society_branch_id(target_society_id uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT branch_id FROM public.societies WHERE id = target_society_id;
$$;

CREATE OR REPLACE FUNCTION public.user_can_access_society(user_uuid uuid, target_society_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    CASE 
      -- Superadmin can access everything
      WHEN (SELECT role FROM public.auth_users WHERE id = user_uuid) = 'SUPER_ADMIN' THEN true
      
      -- Admin can access societies in their branch
      WHEN (SELECT role FROM public.auth_users WHERE id = user_uuid) = 'ADMIN' 
           AND (SELECT branch_id FROM public.auth_users WHERE id = user_uuid) = 
               (SELECT branch_id FROM public.societies WHERE id = target_society_id) THEN true
      
      -- Manager can access societies they manage
      WHEN (SELECT role FROM public.auth_users WHERE id = user_uuid) = 'MANAGER'
           AND target_society_id IN (SELECT id FROM public.societies WHERE manager_id = user_uuid) THEN true
      
      -- Society members can access their own society
      WHEN target_society_id IN (SELECT society_id FROM public.society_members WHERE auth_user_id = user_uuid) THEN true
      
      ELSE false
    END;
$$;

CREATE OR REPLACE FUNCTION public.user_can_manage_society(user_uuid uuid, target_society_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    CASE 
      -- Superadmin can manage everything
      WHEN (SELECT role FROM public.auth_users WHERE id = user_uuid) = 'SUPER_ADMIN' THEN true
      
      -- Admin can manage societies in their branch
      WHEN (SELECT role FROM public.auth_users WHERE id = user_uuid) = 'ADMIN' 
           AND (SELECT branch_id FROM public.auth_users WHERE id = user_uuid) = 
               (SELECT branch_id FROM public.societies WHERE id = target_society_id) THEN true
      
      -- Manager can manage societies they are assigned to
      WHEN (SELECT role FROM public.auth_users WHERE id = user_uuid) = 'MANAGER'
           AND target_society_id IN (SELECT id FROM public.societies WHERE manager_id = user_uuid) THEN true
      
      -- Committee members can manage their society
      WHEN target_society_id IN (
        SELECT society_id FROM public.society_members 
        WHERE auth_user_id = user_uuid AND member_type IN ('committee', 'sct')
      ) THEN true
      
      ELSE false
    END;
$$;