
-- Add a custom_charges column to store additional charge categories as JSON
ALTER TABLE society_charges 
ADD COLUMN custom_charges JSONB DEFAULT '{}'::jsonb;

-- Add a comment to explain the purpose
COMMENT ON COLUMN society_charges.custom_charges IS 'Stores custom charge categories as key-value pairs';
