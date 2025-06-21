
-- Add is_primary column to society_bank_accounts table
ALTER TABLE public.society_bank_accounts 
ADD COLUMN is_primary BOOLEAN DEFAULT FALSE;

-- Create a function to ensure only one primary account per society
CREATE OR REPLACE FUNCTION ensure_single_primary_account()
RETURNS TRIGGER AS $$
BEGIN
  -- If the new/updated account is being set as primary
  IF NEW.is_primary = TRUE THEN
    -- Set all other accounts for this society to non-primary
    UPDATE society_bank_accounts 
    SET is_primary = FALSE 
    WHERE society_id = NEW.society_id AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce single primary account per society
CREATE TRIGGER enforce_single_primary_account
  BEFORE INSERT OR UPDATE ON public.society_bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION ensure_single_primary_account();
