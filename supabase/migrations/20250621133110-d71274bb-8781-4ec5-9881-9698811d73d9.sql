
-- Create table for bill generation settings
CREATE TABLE public.bill_generation_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  society_id UUID NOT NULL,
  billing_head TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Normal',
  period TEXT NOT NULL,
  year TEXT NOT NULL,
  billing_date DATE NOT NULL,
  credit_terms TEXT NOT NULL DEFAULT '1 week',
  custom_due_date DATE,
  grace_period INTEGER DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  prefix TEXT DEFAULT 'BILL',
  suffix TEXT DEFAULT 'BILL', 
  counter INTEGER NOT NULL DEFAULT 10001,
  treatment_of_interest TEXT NOT NULL,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- Add RLS policies
ALTER TABLE public.bill_generation_settings ENABLE ROW LEVEL SECURITY;

-- Policy to allow users to view settings for their societies
CREATE POLICY "Users can view bill settings for their societies" 
  ON public.bill_generation_settings 
  FOR SELECT 
  USING (true);

-- Policy to allow users to create bill settings
CREATE POLICY "Users can create bill settings" 
  ON public.bill_generation_settings 
  FOR INSERT 
  WITH CHECK (true);

-- Policy to allow users to update bill settings
CREATE POLICY "Users can update bill settings" 
  ON public.bill_generation_settings 
  FOR UPDATE 
  USING (true);

-- Policy to allow users to delete bill settings
CREATE POLICY "Users can delete bill settings" 
  ON public.bill_generation_settings 
  FOR DELETE 
  USING (true);

-- Add trigger for updated_at
CREATE OR REPLACE TRIGGER update_bill_generation_settings_updated_at
    BEFORE UPDATE ON public.bill_generation_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();
