-- Insert sample notifications to test the notification system
INSERT INTO public.notifications (
  title,
  message,
  type,
  target_roles,
  target_users,
  is_read,
  user_id,
  created_at,
  metadata
) VALUES 
(
  'Welcome to the System',
  'Welcome! This is a test notification to verify the notification system is working correctly.',
  'system',
  ARRAY['ADMIN', 'MANAGER', 'MEMBER', 'COMMITTEE', 'SCT'],
  ARRAY[]::uuid[],
  false,
  null,
  now(),
  '{"priority": "medium"}'::jsonb
),
(
  'System Maintenance',
  'The system will undergo maintenance tonight from 2 AM to 4 AM.',
  'system',
  ARRAY['ADMIN'],
  ARRAY[]::uuid[],
  false,
  null,
  now() - interval '1 hour',
  '{"priority": "high"}'::jsonb
);