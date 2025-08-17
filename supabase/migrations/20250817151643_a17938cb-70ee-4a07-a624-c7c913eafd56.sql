-- Add missing columns to maintenance tables

-- Add due_date column to maintenance_flat_bill if it doesn't exist
ALTER TABLE maintenance_flat_bill 
ADD COLUMN IF NOT EXISTS due_date DATE DEFAULT (bill_date + INTERVAL '30 days');

-- Add due_date column to maintenance_society_bill if it doesn't exist  
ALTER TABLE maintenance_society_bill 
ADD COLUMN IF NOT EXISTS due_date DATE DEFAULT (bill_date + INTERVAL '30 days');

-- Update existing records to have due_date
UPDATE maintenance_flat_bill 
SET due_date = bill_date + INTERVAL '30 days' 
WHERE due_date IS NULL;

UPDATE maintenance_society_bill 
SET due_date = bill_date + INTERVAL '30 days' 
WHERE due_date IS NULL;

-- Fix maintenance_charge column type in society_members if needed
-- First check the current schema and fix type mismatch
DO $$
BEGIN
    -- Try to alter column if it exists but has wrong type
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'society_members' 
        AND column_name = 'maintenance_charge' 
        AND data_type = 'boolean'
    ) THEN
        -- First drop the column and recreate with correct type
        ALTER TABLE society_members DROP COLUMN IF EXISTS maintenance_charge;
        ALTER TABLE society_members ADD COLUMN maintenance_charge NUMERIC DEFAULT 0;
    END IF;
END
$$;