-- Update maintenance_flat_bill table to make maintenance_bill_id optional
-- and ensure proper defaults
ALTER TABLE public.maintenance_flat_bill 
ALTER COLUMN maintenance_bill_id DROP NOT NULL;

-- Update maintenance_society_bill table to make maintenance_bill_id optional
-- This allows creating standalone society bills without requiring a parent maintenance_bill
ALTER TABLE public.maintenance_society_bill 
ALTER COLUMN maintenance_bill_id DROP NOT NULL;

-- Add bill_month column to maintenance_flat_bill for better tracking
ALTER TABLE public.maintenance_flat_bill 
ADD COLUMN IF NOT EXISTS bill_month DATE DEFAULT CURRENT_DATE;

-- Add bill_month column to maintenance_society_bill for better tracking  
ALTER TABLE public.maintenance_society_bill 
ADD COLUMN IF NOT EXISTS bill_month DATE DEFAULT CURRENT_DATE;

-- Add status column to maintenance_flat_bill for bill tracking
ALTER TABLE public.maintenance_flat_bill 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled'));

-- Add status column to maintenance_society_bill for bill tracking
ALTER TABLE public.maintenance_society_bill 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled'));

-- Add bill_number column to maintenance_flat_bill for unique identification
ALTER TABLE public.maintenance_flat_bill 
ADD COLUMN IF NOT EXISTS bill_number TEXT;

-- Add bill_number column to maintenance_society_bill for unique identification
ALTER TABLE public.maintenance_society_bill 
ADD COLUMN IF NOT EXISTS bill_number TEXT;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_maintenance_flat_bill_society_id ON public.maintenance_flat_bill(society_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_flat_bill_bill_month ON public.maintenance_flat_bill(bill_month);
CREATE INDEX IF NOT EXISTS idx_maintenance_flat_bill_status ON public.maintenance_flat_bill(status);

CREATE INDEX IF NOT EXISTS idx_maintenance_society_bill_society_id ON public.maintenance_society_bill(society_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_society_bill_bill_month ON public.maintenance_society_bill(bill_month);
CREATE INDEX IF NOT EXISTS idx_maintenance_society_bill_status ON public.maintenance_society_bill(status);

-- Update RLS policies to ensure users can work with standalone bills
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can create flat bills for their societies" ON public.maintenance_flat_bill;
DROP POLICY IF EXISTS "Users can view flat bills for their societies" ON public.maintenance_flat_bill;
DROP POLICY IF EXISTS "Users can update flat bills for their societies" ON public.maintenance_flat_bill;
DROP POLICY IF EXISTS "Users can delete flat bills for their societies" ON public.maintenance_flat_bill;

-- Create updated policies for maintenance_flat_bill
CREATE POLICY "Users can create flat bills for their societies" 
ON public.maintenance_flat_bill FOR INSERT
WITH CHECK (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);

CREATE POLICY "Users can view flat bills for their societies" 
ON public.maintenance_flat_bill FOR SELECT
USING (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);

CREATE POLICY "Users can update flat bills for their societies" 
ON public.maintenance_flat_bill FOR UPDATE
USING (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete flat bills for their societies" 
ON public.maintenance_flat_bill FOR DELETE
USING (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);

-- Drop and recreate policies for maintenance_society_bill
DROP POLICY IF EXISTS "Users can create society bills for their societies" ON public.maintenance_society_bill;
DROP POLICY IF EXISTS "Users can view society bills for their societies" ON public.maintenance_society_bill;
DROP POLICY IF EXISTS "Users can update society bills for their societies" ON public.maintenance_society_bill;
DROP POLICY IF EXISTS "Users can delete society bills for their societies" ON public.maintenance_society_bill;

CREATE POLICY "Users can create society bills for their societies" 
ON public.maintenance_society_bill FOR INSERT
WITH CHECK (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);

CREATE POLICY "Users can view society bills for their societies" 
ON public.maintenance_society_bill FOR SELECT
USING (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);

CREATE POLICY "Users can update society bills for their societies" 
ON public.maintenance_society_bill FOR UPDATE
USING (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete society bills for their societies" 
ON public.maintenance_society_bill FOR DELETE
USING (
  society_id IN (
    SELECT society_id FROM society_members 
    WHERE auth_user_id = auth.uid()
  )
);