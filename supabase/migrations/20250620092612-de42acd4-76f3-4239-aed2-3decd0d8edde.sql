
-- Create vendor_services table
CREATE TABLE public.vendor_services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  society_id UUID NOT NULL,
  vendor_name TEXT NOT NULL,
  service_type TEXT NOT NULL,
  visit_date DATE NOT NULL,
  visit_time TIME,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  contact_person TEXT,
  contact_phone TEXT,
  estimated_cost NUMERIC,
  actual_cost NUMERIC,
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security
ALTER TABLE public.vendor_services ENABLE ROW LEVEL SECURITY;

-- Create policies for vendor_services
CREATE POLICY "Users can view vendor services for their society" 
  ON public.vendor_services 
  FOR SELECT 
  USING (true);

CREATE POLICY "Users can create vendor services" 
  ON public.vendor_services 
  FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "Users can update vendor services" 
  ON public.vendor_services 
  FOR UPDATE 
  USING (true);

CREATE POLICY "Users can delete vendor services" 
  ON public.vendor_services 
  FOR DELETE 
  USING (true);

-- Add trigger for updated_at
CREATE TRIGGER update_vendor_services_updated_at
  BEFORE UPDATE ON public.vendor_services
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
