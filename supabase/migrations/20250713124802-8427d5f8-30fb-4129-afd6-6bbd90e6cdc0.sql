-- Make maintenance_bill_id nullable in maintenance_flat_bill table
ALTER TABLE public.maintenance_flat_bill 
ALTER COLUMN maintenance_bill_id DROP NOT NULL;