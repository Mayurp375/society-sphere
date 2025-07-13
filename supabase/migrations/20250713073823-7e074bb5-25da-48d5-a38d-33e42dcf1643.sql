-- Create outstanding_bills table to track unpaid bills
CREATE TABLE public.outstanding_bills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  society_id UUID NOT NULL,
  member_id UUID NOT NULL,
  flat_number TEXT NOT NULL,
  wing_building_no TEXT,
  bill_month DATE NOT NULL, -- The month the bill was for
  bill_type TEXT NOT NULL, -- 'maintenance', 'auto_generated', 'flat_bill'
  original_bill_id UUID NOT NULL, -- Reference to the original bill
  outstanding_amount NUMERIC NOT NULL,
  due_date DATE NOT NULL,
  days_overdue INTEGER GENERATED ALWAYS AS (CURRENT_DATE - due_date) STORED,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partial', 'resolved'))
);

-- Create indexes for better performance
CREATE INDEX idx_outstanding_bills_society_id ON outstanding_bills(society_id);
CREATE INDEX idx_outstanding_bills_member_id ON outstanding_bills(member_id);
CREATE INDEX idx_outstanding_bills_status ON outstanding_bills(status);
CREATE INDEX idx_outstanding_bills_bill_month ON outstanding_bills(bill_month);
CREATE INDEX idx_outstanding_bills_due_date ON outstanding_bills(due_date);

-- Add foreign key constraints
ALTER TABLE outstanding_bills 
ADD CONSTRAINT fk_outstanding_bills_society 
FOREIGN KEY (society_id) REFERENCES societies(id) ON DELETE CASCADE;

ALTER TABLE outstanding_bills 
ADD CONSTRAINT fk_outstanding_bills_member 
FOREIGN KEY (member_id) REFERENCES society_members(id) ON DELETE CASCADE;

-- Create trigger to update the updated_at timestamp
CREATE TRIGGER update_outstanding_bills_updated_at
  BEFORE UPDATE ON outstanding_bills
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE outstanding_bills ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for outstanding_bills
CREATE POLICY "Users can view outstanding bills for their societies" 
  ON outstanding_bills 
  FOR SELECT 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create outstanding bills for their societies" 
  ON outstanding_bills 
  FOR INSERT 
  WITH CHECK (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update outstanding bills for their societies" 
  ON outstanding_bills 
  FOR UPDATE 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete outstanding bills for their societies" 
  ON outstanding_bills 
  FOR DELETE 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

-- Function to automatically create outstanding bills for unpaid last month bills
CREATE OR REPLACE FUNCTION public.create_outstanding_bills_for_last_month()
RETURNS void AS $$
DECLARE
  last_month_start DATE;
  last_month_end DATE;
  bill_record RECORD;
BEGIN
  -- Calculate last month's date range
  last_month_start := DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')::DATE;
  last_month_end := (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 day')::DATE;
  
  -- Process auto_generated_bills from last month that are unpaid
  FOR bill_record IN
    SELECT 
      agb.id as bill_id,
      agb.society_id,
      agb.member_id,
      agb.flat_number,
      agb.wing_building_no,
      agb.generation_month as bill_month,
      agb.due_date,
      (agb.total_amount - COALESCE(agb.paid_amount, 0)) as outstanding_amount
    FROM auto_generated_bills agb
    WHERE agb.generation_month >= last_month_start 
      AND agb.generation_month <= last_month_end
      AND agb.status IN ('generated', 'sent')
      AND (agb.total_amount - COALESCE(agb.paid_amount, 0)) > 0
      AND NOT EXISTS (
        SELECT 1 FROM outstanding_bills ob 
        WHERE ob.original_bill_id = agb.id AND ob.bill_type = 'auto_generated'
      )
  LOOP
    INSERT INTO outstanding_bills (
      society_id, member_id, flat_number, wing_building_no, 
      bill_month, bill_type, original_bill_id, outstanding_amount, due_date
    ) VALUES (
      bill_record.society_id, bill_record.member_id, bill_record.flat_number, 
      bill_record.wing_building_no, bill_record.bill_month, 'auto_generated', 
      bill_record.bill_id, bill_record.outstanding_amount, bill_record.due_date
    );
  END LOOP;

  -- Process maintenance_bills from last month that are unpaid
  FOR bill_record IN
    SELECT 
      mb.id as bill_id,
      mb.society_id,
      sm.id as member_id,
      mb.flat_number,
      '' as wing_building_no,
      mb.bill_date as bill_month,
      mb.due_date,
      (mb.amount - COALESCE(mb.paid_amount, 0)) as outstanding_amount
    FROM maintenance_bills mb
    LEFT JOIN society_members sm ON sm.flat_number = mb.flat_number AND sm.society_id = mb.society_id
    WHERE mb.bill_date >= last_month_start 
      AND mb.bill_date <= last_month_end
      AND mb.status IN ('pending', 'partial')
      AND (mb.amount - COALESCE(mb.paid_amount, 0)) > 0
      AND sm.id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM outstanding_bills ob 
        WHERE ob.original_bill_id = mb.id AND ob.bill_type = 'maintenance'
      )
  LOOP
    INSERT INTO outstanding_bills (
      society_id, member_id, flat_number, wing_building_no, 
      bill_month, bill_type, original_bill_id, outstanding_amount, due_date
    ) VALUES (
      bill_record.society_id, bill_record.member_id, bill_record.flat_number, 
      bill_record.wing_building_no, bill_record.bill_month, 'maintenance', 
      bill_record.bill_id, bill_record.outstanding_amount, bill_record.due_date
    );
  END LOOP;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update outstanding bills when payments are made
CREATE OR REPLACE FUNCTION public.update_outstanding_bills_on_payment()
RETURNS TRIGGER AS $$
BEGIN
  -- Update outstanding bills for auto_generated_bills
  IF TG_TABLE_NAME = 'auto_generated_bills' THEN
    UPDATE outstanding_bills 
    SET 
      outstanding_amount = NEW.total_amount - COALESCE(NEW.paid_amount, 0),
      status = CASE 
        WHEN NEW.total_amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN 'resolved'
        WHEN NEW.paid_amount > 0 AND NEW.total_amount - COALESCE(NEW.paid_amount, 0) > 0 THEN 'partial'
        ELSE 'pending'
      END,
      resolved_at = CASE 
        WHEN NEW.total_amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN now()
        ELSE NULL
      END,
      updated_at = now()
    WHERE original_bill_id = NEW.id AND bill_type = 'auto_generated';
  END IF;

  -- Update outstanding bills for maintenance_bills
  IF TG_TABLE_NAME = 'maintenance_bills' THEN
    UPDATE outstanding_bills 
    SET 
      outstanding_amount = NEW.amount - COALESCE(NEW.paid_amount, 0),
      status = CASE 
        WHEN NEW.amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN 'resolved'
        WHEN NEW.paid_amount > 0 AND NEW.amount - COALESCE(NEW.paid_amount, 0) > 0 THEN 'partial'
        ELSE 'pending'
      END,
      resolved_at = CASE 
        WHEN NEW.amount - COALESCE(NEW.paid_amount, 0) <= 0 THEN now()
        ELSE NULL
      END,
      updated_at = now()
    WHERE original_bill_id = NEW.id AND bill_type = 'maintenance';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update outstanding bills when payments are made
CREATE TRIGGER update_outstanding_on_auto_bill_payment
  AFTER UPDATE ON auto_generated_bills
  FOR EACH ROW
  WHEN (OLD.paid_amount IS DISTINCT FROM NEW.paid_amount)
  EXECUTE FUNCTION update_outstanding_bills_on_payment();

CREATE TRIGGER update_outstanding_on_maintenance_bill_payment
  AFTER UPDATE ON maintenance_bills
  FOR EACH ROW
  WHEN (OLD.paid_amount IS DISTINCT FROM NEW.paid_amount)
  EXECUTE FUNCTION update_outstanding_bills_on_payment();

-- Add comment to explain the purpose
COMMENT ON TABLE outstanding_bills IS 'Tracks unpaid bills from previous months to show outstanding amounts';
COMMENT ON FUNCTION create_outstanding_bills_for_last_month IS 'Creates outstanding bill records for unpaid bills from the previous month';
COMMENT ON FUNCTION update_outstanding_bills_on_payment IS 'Updates outstanding bill status when payments are made on original bills';