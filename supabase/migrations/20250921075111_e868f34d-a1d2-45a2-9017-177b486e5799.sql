-- Enable RLS on all tables that need it (CRITICAL security fix)
-- First, let's check which tables need RLS enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND rowsecurity = false 
AND tablename NOT IN ('spatial_ref_sys');

-- Enable RLS on key tables that are missing it
ALTER TABLE public.societies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.society_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.society_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.society_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_services ENABLE ROW LEVEL SECURITY;