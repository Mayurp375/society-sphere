-- Merge maintenance_bills and outstanding_bills tables
-- This migration will enhance maintenance_bills to include outstanding functionality

-- First, add new columns to maintenance_bills to support outstanding bill functionality
ALTER TABLE maintenance_bills 
ADD COLUMN IF NOT EXISTS member_id uuid,
ADD COLUMN IF NOT EXISTS flat_number text,
ADD COLUMN IF NOT EXISTS wing_building_no text,
ADD COLUMN IF NOT EXISTS bill_type text DEFAULT 'maintenance',
ADD COLUMN IF NOT EXISTS interest_on_principal numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS interest_amount_brought_forward numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS resolved_at timestamp with time zone;

-- Update existing maintenance_bills to have member_id and flat_number from society_members
UPDATE maintenance_bills 
SET member_id = sm.id,
    flat_number = COALESCE(maintenance_bills.flat_number, sm.flat_number),
    wing_building_no = COALESCE(maintenance_bills.wing_building_no, sm.wing_building_no)
FROM society_members sm 
WHERE maintenance_bills.flat_number = sm.flat_number 
  AND maintenance_bills.society_id = sm.society_id
  AND maintenance_bills.member_id IS NULL;

-- Migrate data from outstanding_bills to maintenance_bills
INSERT INTO maintenance_bills (
  id, society_id, member_id, flat_number, wing_building_no, amount, 
  bill_date, due_date, bill_number, description, category, particulars, 
  status, paid_amount, outstanding_amount, interest_on_principal, 
  bill_type, month_id, created_at, updated_at, created_by, resolved_at
)
SELECT 
  ob.id,
  ob.society_id,
  ob.member_id,
  ob.flat_number,
  ob.wing_building_no,
  ob.outstanding_amount as amount,
  ob.bill_month as bill_date,
  ob.due_date,
  'OB-' || ob.id as bill_number,
  'Outstanding bill from ' || ob.bill_type as description,
  'outstanding' as category,
  'Outstanding amount from previous bills' as particulars,
  ob.status,
  0 as paid_amount,
  ob.outstanding_amount,
  COALESCE(ob.interest_on_principal, 0),
  ob.bill_type,
  ob.month_id,
  ob.created_at,
  ob.updated_at,
  (SELECT id FROM auth_users LIMIT 1) as created_by, -- Use first admin user
  ob.resolved_at
FROM outstanding_bills ob
WHERE NOT EXISTS (
  SELECT 1 FROM maintenance_bills mb 
  WHERE mb.id = ob.id
);

-- Update maintenance_bills status based on payment amounts
UPDATE maintenance_bills 
SET status = CASE 
  WHEN paid_amount >= amount THEN 'paid'
  WHEN paid_amount > 0 AND paid_amount < amount THEN 'partial'
  ELSE 'unpaid'
END
WHERE status != 'paid';

-- Create function to calculate interest for unpaid bills
CREATE OR REPLACE FUNCTION calculate_monthly_interest()
RETURNS TRIGGER AS $$
DECLARE
  previous_month_bills RECORD;
  interest_amount NUMERIC DEFAULT 0;
  brought_forward_interest NUMERIC DEFAULT 0;
BEGIN
  -- Only process if this is a new bill being inserted
  IF TG_OP = 'INSERT' THEN
    -- Calculate interest from previous month's unpaid bills
    FOR previous_month_bills IN
      SELECT 
        (amount - COALESCE(paid_amount, 0)) as unpaid_amount,
        interest_on_principal,
        interest_amount_brought_forward
      FROM maintenance_bills 
      WHERE society_id = NEW.society_id 
        AND member_id = NEW.member_id
        AND flat_number = NEW.flat_number
        AND status IN ('unpaid', 'partial')
        AND bill_date < NEW.bill_date
        AND bill_date >= (NEW.bill_date - INTERVAL '2 months')
      ORDER BY bill_date DESC
    LOOP
      -- Calculate 20% interest on unpaid principal amount
      interest_amount := interest_amount + (previous_month_bills.unpaid_amount * 0.20);
      
      -- Add any previous interest that was brought forward
      brought_forward_interest := brought_forward_interest + 
        COALESCE(previous_month_bills.interest_on_principal, 0) +
        COALESCE(previous_month_bills.interest_amount_brought_forward, 0);
    END LOOP;
    
    -- Update the new bill with calculated interest
    NEW.interest_on_principal := interest_amount;
    NEW.interest_amount_brought_forward := brought_forward_interest;
    NEW.amount := NEW.amount + interest_amount + brought_forward_interest;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically calculate interest for new bills
DROP TRIGGER IF EXISTS trigger_calculate_interest ON maintenance_bills;
CREATE TRIGGER trigger_calculate_interest
  BEFORE INSERT ON maintenance_bills
  FOR EACH ROW
  EXECUTE FUNCTION calculate_monthly_interest();

-- Create function to update bill status when payments are made
CREATE OR REPLACE FUNCTION update_bill_payment_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Update status based on payment amount
  NEW.status := CASE 
    WHEN NEW.paid_amount >= NEW.amount THEN 'paid'
    WHEN NEW.paid_amount > 0 AND NEW.paid_amount < NEW.amount THEN 'partial'
    ELSE 'unpaid'
  END;
  
  -- Update outstanding amount
  NEW.outstanding_amount := NEW.amount - COALESCE(NEW.paid_amount, 0);
  
  -- Set resolved date if fully paid
  IF NEW.status = 'paid' AND OLD.status != 'paid' THEN
    NEW.resolved_at := now();
  ELSIF NEW.status != 'paid' THEN
    NEW.resolved_at := NULL;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update status on payment changes
DROP TRIGGER IF EXISTS trigger_update_payment_status ON maintenance_bills;
CREATE TRIGGER trigger_update_payment_status
  BEFORE UPDATE ON maintenance_bills
  FOR EACH ROW
  WHEN (OLD.paid_amount IS DISTINCT FROM NEW.paid_amount)
  EXECUTE FUNCTION update_bill_payment_status();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_maintenance_bills_member_date ON maintenance_bills(member_id, bill_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_bills_status ON maintenance_bills(status);
CREATE INDEX IF NOT EXISTS idx_maintenance_bills_society_flat ON maintenance_bills(society_id, flat_number);

-- Update RLS policies to include new functionality
DROP POLICY IF EXISTS "Users can view bills for their societies" ON maintenance_bills;
CREATE POLICY "Users can view bills for their societies" ON maintenance_bills
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM societies s
    LEFT JOIN society_members sm ON s.id = sm.society_id
    WHERE s.id = maintenance_bills.society_id 
    AND (sm.auth_user_id = auth.uid() OR s.manager_id = auth.uid())
  )
);

-- Update other policies similarly
DROP POLICY IF EXISTS "Committee members and managers can create bills" ON maintenance_bills;
CREATE POLICY "Committee members and managers can create bills" ON maintenance_bills
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM societies s
    LEFT JOIN society_members sm ON s.id = sm.society_id
    WHERE s.id = society_id 
    AND ((sm.auth_user_id = auth.uid() AND sm.member_type IN ('committee', 'sct')) OR s.manager_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "Committee members and managers can update bills" ON maintenance_bills;
CREATE POLICY "Committee members and managers can update bills" ON maintenance_bills
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM societies s
    LEFT JOIN society_members sm ON s.id = sm.society_id
    WHERE s.id = maintenance_bills.society_id 
    AND ((sm.auth_user_id = auth.uid() AND sm.member_type IN ('committee', 'sct')) OR s.manager_id = auth.uid())
  )
);

-- Drop outstanding_bills table after migration (commented out for safety)
-- DROP TABLE IF EXISTS outstanding_bills;