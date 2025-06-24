
-- Add status field to maintenance_bills table
ALTER TABLE maintenance_bills ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';
