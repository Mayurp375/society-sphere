-- Add interest_on_principal and month_id fields to outstanding_bills table
ALTER TABLE outstanding_bills 
ADD COLUMN interest_on_principal numeric DEFAULT 0,
ADD COLUMN month_id text;