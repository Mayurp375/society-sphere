-- Enable RLS on notifications table (CRITICAL security fix)
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;