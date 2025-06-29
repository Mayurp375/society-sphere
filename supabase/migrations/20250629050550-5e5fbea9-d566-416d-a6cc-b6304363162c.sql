
-- Add a status column to finance_in_out table to track payment status
ALTER TABLE finance_in_out ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Paid';

-- Add a maintenance_bill_id column to link finance entries to maintenance bills
ALTER TABLE finance_in_out ADD COLUMN IF NOT EXISTS maintenance_bill_id UUID;

-- Add foreign key constraint to link finance_in_out to maintenance_bills
ALTER TABLE finance_in_out 
ADD CONSTRAINT fk_finance_maintenance_bill 
FOREIGN KEY (maintenance_bill_id) REFERENCES maintenance_bills(id) ON DELETE SET NULL;

-- Add paid_amount and outstanding_amount columns to maintenance_bills for tracking
ALTER TABLE maintenance_bills ADD COLUMN IF NOT EXISTS paid_amount NUMERIC DEFAULT 0;
ALTER TABLE maintenance_bills ADD COLUMN IF NOT EXISTS outstanding_amount NUMERIC GENERATED ALWAYS AS (amount - paid_amount) STORED;

-- Create function to update maintenance bill payment status
CREATE OR REPLACE FUNCTION update_maintenance_bill_payment()
RETURNS TRIGGER AS $$
BEGIN
    -- Only process if this is linked to a maintenance bill
    IF NEW.maintenance_bill_id IS NOT NULL THEN
        -- Update the paid amount in maintenance_bills based on finance entries
        UPDATE maintenance_bills 
        SET paid_amount = COALESCE((
            SELECT SUM(amount) 
            FROM finance_in_out 
            WHERE maintenance_bill_id = NEW.maintenance_bill_id 
            AND status = 'Paid'
            AND category IN ('Sales', 'Services', 'Rent Income', 'Interest', 'Commission', 'Investments', 'Misc. Income')
        ), 0)
        WHERE id = NEW.maintenance_bill_id;
        
        -- Update maintenance bill status based on payment
        UPDATE maintenance_bills 
        SET status = CASE 
            WHEN paid_amount >= amount THEN 'paid'
            WHEN paid_amount > 0 THEN 'partial'
            ELSE 'pending'
        END
        WHERE id = NEW.maintenance_bill_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update maintenance bill payments
CREATE TRIGGER trigger_update_maintenance_payment
    AFTER INSERT OR UPDATE OR DELETE ON finance_in_out
    FOR EACH ROW
    EXECUTE FUNCTION update_maintenance_bill_payment();

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_finance_in_out_maintenance_bill ON finance_in_out(maintenance_bill_id);
