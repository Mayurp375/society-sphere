-- Add missing columns to maintenance tables with simple defaults

-- Add due_date column to maintenance_flat_bill
ALTER TABLE maintenance_flat_bill 
ADD COLUMN IF NOT EXISTS due_date DATE;

-- Add due_date column to maintenance_society_bill  
ALTER TABLE maintenance_society_bill 
ADD COLUMN IF NOT EXISTS due_date DATE;

-- Update existing records to have due_date using a simple calculation
UPDATE maintenance_flat_bill 
SET due_date = bill_date + INTERVAL '30 days' 
WHERE due_date IS NULL;

UPDATE maintenance_society_bill 
SET due_date = bill_date + INTERVAL '30 days' 
WHERE due_date IS NULL;