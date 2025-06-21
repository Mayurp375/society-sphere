
-- Add barcode_image and upi_id columns to society_bank_accounts table
ALTER TABLE public.society_bank_accounts 
ADD COLUMN barcode_image TEXT,
ADD COLUMN upi_id TEXT;
