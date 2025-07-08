-- Create table for flat-specific bills/charges
CREATE TABLE public.flat_bills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  society_id UUID NOT NULL,
  flat_number TEXT NOT NULL,
  wing_building_no TEXT,
  member_id UUID,
  bill_month DATE NOT NULL, -- Store as first day of the month (e.g., 2024-01-01 for January 2024)
  category TEXT NOT NULL, -- e.g., 'Water', 'Electricity', 'Parking', 'Fine', 'Other'
  particulars TEXT NOT NULL, -- e.g., 'Extra Water Usage', 'Late Payment Fine', 'Additional Parking'
  amount NUMERIC NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  paid_at TIMESTAMP WITH TIME ZONE,
  payment_reference TEXT
);

-- Create indexes for better query performance
CREATE INDEX idx_flat_bills_society_flat ON flat_bills(society_id, flat_number);
CREATE INDEX idx_flat_bills_society_month ON flat_bills(society_id, bill_month);
CREATE INDEX idx_flat_bills_member ON flat_bills(member_id);
CREATE INDEX idx_flat_bills_category ON flat_bills(category);
CREATE INDEX idx_flat_bills_status ON flat_bills(status);

-- Add foreign key constraints
ALTER TABLE flat_bills 
ADD CONSTRAINT fk_flat_bills_society 
FOREIGN KEY (society_id) REFERENCES societies(id) ON DELETE CASCADE;

ALTER TABLE flat_bills 
ADD CONSTRAINT fk_flat_bills_member 
FOREIGN KEY (member_id) REFERENCES society_members(id) ON DELETE SET NULL;

ALTER TABLE flat_bills 
ADD CONSTRAINT fk_flat_bills_created_by 
FOREIGN KEY (created_by) REFERENCES auth_users(id);

-- Create trigger to update the updated_at timestamp
CREATE TRIGGER update_flat_bills_updated_at
  BEFORE UPDATE ON flat_bills
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE flat_bills ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for flat_bills
CREATE POLICY "Users can view flat bills for their societies" 
  ON flat_bills 
  FOR SELECT 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create flat bills for their societies" 
  ON flat_bills 
  FOR INSERT 
  WITH CHECK (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update flat bills for their societies" 
  ON flat_bills 
  FOR UPDATE 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete flat bills for their societies" 
  ON flat_bills 
  FOR DELETE 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

-- Add comment to explain the purpose
COMMENT ON TABLE flat_bills IS 'Stores additional charges/bills for specific flats that are not part of regular maintenance bills';
COMMENT ON COLUMN flat_bills.bill_month IS 'The month for which this charge applies (stored as first day of month)';
COMMENT ON COLUMN flat_bills.category IS 'Category of the charge (e.g., Water, Electricity, Parking, Fine, Other)';
COMMENT ON COLUMN flat_bills.particulars IS 'Specific details of the charge (e.g., Extra Water Usage, Late Payment Fine)'; 