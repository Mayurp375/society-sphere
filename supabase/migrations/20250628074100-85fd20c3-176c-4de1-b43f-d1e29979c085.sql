
-- Remove maintenance_charge column from society_charges table
ALTER TABLE society_charges DROP COLUMN IF EXISTS maintenance_charge;
