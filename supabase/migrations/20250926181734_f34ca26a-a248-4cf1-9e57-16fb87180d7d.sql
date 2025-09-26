-- Fix critical security issues: Enable RLS on all tables with policies

-- Enable RLS on all tables that have policies but RLS disabled
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.annual_maintenance_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_regularization ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auto_generated_bill_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auto_generated_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_generation_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_generation_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_report ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_ranges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fd_details_report ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_in_out ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_flat_bill ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_society_bill ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outstanding_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ownership_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_history ENABLE ROW LEVEL SECURITY;

-- Fix function search paths for security
ALTER FUNCTION public.ensure_single_primary_account() SET search_path = 'public';
ALTER FUNCTION public.check_max_accounts_per_society() SET search_path = 'public';
ALTER FUNCTION public.create_outstanding_bills_for_last_month() SET search_path = 'public';
ALTER FUNCTION public.get_member_data(uuid) SET search_path = 'public';
ALTER FUNCTION public.update_bill_payment_status() SET search_path = 'public';
ALTER FUNCTION public.calculate_monthly_interest() SET search_path = 'public';
ALTER FUNCTION public.handle_maintenance_bill_status_change() SET search_path = 'public';
ALTER FUNCTION public.sync_maintenance_bills_to_outstanding() SET search_path = 'public';
ALTER FUNCTION public.update_maintenance_bill_payment() SET search_path = 'public';
ALTER FUNCTION public.update_outstanding_bills_on_payment() SET search_path = 'public';