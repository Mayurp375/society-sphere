
-- Remove the foreign key constraint on created_by column
ALTER TABLE annual_maintenance_contracts 
DROP CONSTRAINT IF EXISTS annual_maintenance_contracts_created_by_fkey;
