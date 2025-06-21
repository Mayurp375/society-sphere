
-- Add missing columns to society_charges table
ALTER TABLE public.society_charges 
ADD COLUMN IF NOT EXISTS charge_patterns jsonb DEFAULT '{}',
ADD COLUMN IF NOT EXISTS sinking_charge numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS repairing_charge numeric DEFAULT 0;

-- Update existing rows to have default values for the new columns
UPDATE public.society_charges 
SET charge_patterns = '{}' 
WHERE charge_patterns IS NULL;

UPDATE public.society_charges 
SET sinking_charge = 0 
WHERE sinking_charge IS NULL;

UPDATE public.society_charges 
SET repairing_charge = 0 
WHERE repairing_charge IS NULL;
