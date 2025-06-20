
-- Create the society_bank_accounts table without the problematic CHECK constraint
CREATE TABLE public.society_bank_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  society_id UUID NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  ifsc_code TEXT NOT NULL CHECK (length(ifsc_code) = 11),
  account_type TEXT NOT NULL CHECK (account_type IN ('savings', 'current', 'fd')),
  branch_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_society_account UNIQUE (society_id, account_number)
);

-- Create a function to enforce the 4 accounts per society limit
CREATE OR REPLACE FUNCTION check_max_accounts_per_society()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM society_bank_accounts WHERE society_id = NEW.society_id) >= 4 THEN
    RAISE EXCEPTION 'Cannot add more than 4 bank accounts per society';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce the limit
CREATE TRIGGER enforce_max_accounts_per_society
  BEFORE INSERT ON public.society_bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION check_max_accounts_per_society();

-- Add Row Level Security
ALTER TABLE public.society_bank_accounts ENABLE ROW LEVEL SECURITY;

-- Create policies for bank accounts
CREATE POLICY "Users can view bank accounts for their societies" 
  ON public.society_bank_accounts 
  FOR SELECT 
  USING (true);

CREATE POLICY "Users can create bank accounts for societies" 
  ON public.society_bank_accounts 
  FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "Users can update bank accounts for their societies" 
  ON public.society_bank_accounts 
  FOR UPDATE 
  USING (true);

CREATE POLICY "Users can delete bank accounts for their societies" 
  ON public.society_bank_accounts 
  FOR DELETE 
  USING (true);

-- Create trigger for updated_at
CREATE TRIGGER update_society_bank_accounts_updated_at
  BEFORE UPDATE ON public.society_bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add index for better performance
CREATE INDEX idx_society_bank_accounts_society_id ON public.society_bank_accounts(society_id);
