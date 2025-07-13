-- Create maintenance_flat_bill table
CREATE TABLE public.maintenance_flat_bill (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  maintenance_bill_id UUID NOT NULL REFERENCES maintenance_bills(id) ON DELETE CASCADE,
  flat_number TEXT NOT NULL,
  wing_building_no TEXT,
  particulars TEXT NOT NULL,
  additional_notes TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID NOT NULL,
  society_id UUID NOT NULL
);

-- Create maintenance_society_bill table
CREATE TABLE public.maintenance_society_bill (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  maintenance_bill_id UUID NOT NULL REFERENCES maintenance_bills(id) ON DELETE CASCADE,
  particulars TEXT NOT NULL,
  additional_notes TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID NOT NULL,
  society_id UUID NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.maintenance_flat_bill ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_society_bill ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for maintenance_flat_bill
CREATE POLICY "Users can view flat bills for their societies" 
ON public.maintenance_flat_bill 
FOR SELECT 
USING (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

CREATE POLICY "Users can create flat bills for their societies" 
ON public.maintenance_flat_bill 
FOR INSERT 
WITH CHECK (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

CREATE POLICY "Users can update flat bills for their societies" 
ON public.maintenance_flat_bill 
FOR UPDATE 
USING (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

CREATE POLICY "Users can delete flat bills for their societies" 
ON public.maintenance_flat_bill 
FOR DELETE 
USING (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

-- Create RLS policies for maintenance_society_bill
CREATE POLICY "Users can view society bills for their societies" 
ON public.maintenance_society_bill 
FOR SELECT 
USING (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

CREATE POLICY "Users can create society bills for their societies" 
ON public.maintenance_society_bill 
FOR INSERT 
WITH CHECK (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

CREATE POLICY "Users can update society bills for their societies" 
ON public.maintenance_society_bill 
FOR UPDATE 
USING (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

CREATE POLICY "Users can delete society bills for their societies" 
ON public.maintenance_society_bill 
FOR DELETE 
USING (society_id IN (
  SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
));

-- Create triggers for updated_at
CREATE TRIGGER update_maintenance_flat_bill_updated_at
BEFORE UPDATE ON public.maintenance_flat_bill
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_maintenance_society_bill_updated_at
BEFORE UPDATE ON public.maintenance_society_bill
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();