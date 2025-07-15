
-- Function to automatically create outstanding bills from unpaid maintenance bills (previous months only)
CREATE OR REPLACE FUNCTION public.sync_maintenance_bills_to_outstanding()
RETURNS void AS $$
DECLARE
  bill_record RECORD;
  current_month_start DATE;
BEGIN
  -- Get the start of current month
  current_month_start := DATE_TRUNC('month', CURRENT_DATE)::DATE;
  
  -- Process unpaid maintenance_bills from previous months only
  FOR bill_record IN
    SELECT 
      mb.id as bill_id,
      mb.society_id,
      sm.id as member_id,
      mb.flat_number,
      COALESCE(sm.wing_building_no, '') as wing_building_no,
      mb.bill_date as bill_month,
      mb.due_date,
      mb.amount as outstanding_amount,
      mb.month_id
    FROM maintenance_bills mb
    LEFT JOIN society_members sm ON sm.flat_number = mb.flat_number AND sm.society_id = mb.society_id
    WHERE mb.bill_date < current_month_start -- Only previous months
      AND mb.status IN ('unpaid', 'pending')
      AND mb.amount > 0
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

-- Function to handle maintenance bill status changes
CREATE OR REPLACE FUNCTION public.handle_maintenance_bill_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- If status changed from unpaid to paid, remove from outstanding_bills
  IF OLD.status IN ('unpaid', 'pending') AND NEW.status = 'paid' THEN
    DELETE FROM outstanding_bills 
    WHERE original_bill_id = NEW.id AND bill_type = 'maintenance';
  END IF;
  
  -- If status changed from paid to unpaid, and it's from previous month, add to outstanding_bills
  IF OLD.status = 'paid' AND NEW.status IN ('unpaid', 'pending') THEN
    -- Only add if it's from previous months (not current month)
    IF NEW.bill_date < DATE_TRUNC('month', CURRENT_DATE)::DATE THEN
      -- Get member info
      INSERT INTO outstanding_bills (
        society_id, member_id, flat_number, wing_building_no, 
        bill_month, bill_type, original_bill_id, outstanding_amount, due_date
      )
      SELECT 
        NEW.society_id,
        sm.id,
        NEW.flat_number,
        COALESCE(sm.wing_building_no, ''),
        NEW.bill_date,
        'maintenance',
        NEW.id,
        NEW.amount,
        NEW.due_date
      FROM society_members sm 
      WHERE sm.flat_number = NEW.flat_number AND sm.society_id = NEW.society_id
      AND NOT EXISTS (
        SELECT 1 FROM outstanding_bills ob 
        WHERE ob.original_bill_id = NEW.id AND ob.bill_type = 'maintenance'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle maintenance bill deletion
CREATE OR REPLACE FUNCTION public.handle_maintenance_bill_deletion()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete corresponding outstanding bill when maintenance bill is deleted
  DELETE FROM outstanding_bills 
  WHERE original_bill_id = OLD.id AND bill_type = 'maintenance';
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for maintenance bill status changes
DROP TRIGGER IF EXISTS maintenance_bill_status_change_trigger ON maintenance_bills;
CREATE TRIGGER maintenance_bill_status_change_trigger
  AFTER UPDATE ON maintenance_bills
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION handle_maintenance_bill_status_change();

-- Create trigger for maintenance bill deletion
DROP TRIGGER IF EXISTS maintenance_bill_deletion_trigger ON maintenance_bills;
CREATE TRIGGER maintenance_bill_deletion_trigger
  AFTER DELETE ON maintenance_bills
  FOR EACH ROW
  EXECUTE FUNCTION handle_maintenance_bill_deletion();

-- Enable realtime for outstanding_bills table
ALTER TABLE outstanding_bills REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE outstanding_bills;

-- Enable realtime for maintenance_bills table
ALTER TABLE maintenance_bills REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE maintenance_bills;

-- Run initial sync for existing unpaid bills
SELECT public.sync_maintenance_bills_to_outstanding();
