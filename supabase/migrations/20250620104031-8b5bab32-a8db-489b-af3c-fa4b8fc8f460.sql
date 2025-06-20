
-- Add interest_rate column to society_charges table
ALTER TABLE society_charges 
ADD COLUMN interest_rate numeric DEFAULT 0;
