
-- Create a table to store auto-generated maintenance bills with detailed tracking
CREATE TABLE public.auto_generated_bills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  society_id UUID NOT NULL,
  member_id UUID NOT NULL,
  flat_number TEXT NOT NULL,
  wing_building_no TEXT,
  bill_number TEXT NOT NULL,
  generation_month DATE NOT NULL, -- Store as first day of the month (e.g., 2024-01-01 for January 2024)
  bill_date DATE NOT NULL,
  due_date DATE NOT NULL,
  
  -- Individual charge breakdown
  maintenance_charge NUMERIC DEFAULT 0,
  parking_charge NUMERIC DEFAULT 0,
  stilt_charge NUMERIC DEFAULT 0,
  sinking_charge NUMERIC DEFAULT 0,
  repairing_charge NUMERIC DEFAULT 0,
  fine_charge NUMERIC DEFAULT 0,
  outstanding_amount NUMERIC DEFAULT 0,
  interest_amount NUMERIC DEFAULT 0,
  custom_charges JSONB DEFAULT '{}',
  
  -- Total amounts
  total_amount NUMERIC NOT NULL,
  paid_amount NUMERIC DEFAULT 0,
  balance_amount NUMERIC GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  
  -- Bill status and metadata
  status TEXT NOT NULL DEFAULT 'generated' CHECK (status IN ('generated', 'sent', 'paid', 'overdue', 'cancelled')),
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'partial', 'paid')),
  
  -- Generation metadata
  generated_by UUID NOT NULL,
  generation_batch_id UUID, -- To group bills generated in the same batch
  generation_settings_id UUID, -- Reference to bill_generation_settings used
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  sent_at TIMESTAMP WITH TIME ZONE,
  paid_at TIMESTAMP WITH TIME ZONE,
  
  -- Additional metadata
  notes TEXT,
  payment_reference TEXT,
  metadata JSONB DEFAULT '{}'
);

-- Create indexes for better query performance
CREATE INDEX idx_auto_generated_bills_society_month ON auto_generated_bills(society_id, generation_month);
CREATE INDEX idx_auto_generated_bills_member ON auto_generated_bills(member_id);
CREATE INDEX idx_auto_generated_bills_flat ON auto_generated_bills(society_id, flat_number);
CREATE INDEX idx_auto_generated_bills_status ON auto_generated_bills(status);
CREATE INDEX idx_auto_generated_bills_batch ON auto_generated_bills(generation_batch_id);
CREATE INDEX idx_auto_generated_bills_bill_number ON auto_generated_bills(bill_number);

-- Add foreign key constraints
ALTER TABLE auto_generated_bills 
ADD CONSTRAINT fk_auto_generated_bills_society 
FOREIGN KEY (society_id) REFERENCES societies(id) ON DELETE CASCADE;

ALTER TABLE auto_generated_bills 
ADD CONSTRAINT fk_auto_generated_bills_member 
FOREIGN KEY (member_id) REFERENCES society_members(id) ON DELETE CASCADE;

ALTER TABLE auto_generated_bills 
ADD CONSTRAINT fk_auto_generated_bills_generated_by 
FOREIGN KEY (generated_by) REFERENCES auth_users(id);

ALTER TABLE auto_generated_bills 
ADD CONSTRAINT fk_auto_generated_bills_settings 
FOREIGN KEY (generation_settings_id) REFERENCES bill_generation_settings(id);

-- Create trigger to update the updated_at timestamp
CREATE TRIGGER update_auto_generated_bills_updated_at
  BEFORE UPDATE ON auto_generated_bills
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create a table to track charge-wise breakdown for each bill
CREATE TABLE public.auto_generated_bill_charges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bill_id UUID NOT NULL REFERENCES auto_generated_bills(id) ON DELETE CASCADE,
  charge_type TEXT NOT NULL, -- e.g., 'maintenance', 'parking', 'sinking', 'custom'
  charge_name TEXT NOT NULL, -- e.g., 'Monthly Maintenance', 'Two Wheeler Parking'
  amount NUMERIC NOT NULL,
  calculation_basis TEXT, -- e.g., 'per_sqft', 'flat_rate', 'custom'
  calculation_value NUMERIC, -- e.g., rate per sqft, flat amount
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for charge breakdown queries
CREATE INDEX idx_auto_generated_bill_charges_bill ON auto_generated_bill_charges(bill_id);
CREATE INDEX idx_auto_generated_bill_charges_type ON auto_generated_bill_charges(charge_type);

-- Create a table to track monthly generation batches
CREATE TABLE public.bill_generation_batches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  society_id UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  generation_month DATE NOT NULL,
  batch_name TEXT NOT NULL,
  total_bills_generated INTEGER DEFAULT 0,
  total_amount NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'failed')),
  generated_by UUID NOT NULL REFERENCES auth_users(id),
  generation_settings_id UUID REFERENCES bill_generation_settings(id),
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for batch tracking
CREATE INDEX idx_bill_generation_batches_society_month ON bill_generation_batches(society_id, generation_month);
CREATE INDEX idx_bill_generation_batches_status ON bill_generation_batches(status);

-- Enable Row Level Security
ALTER TABLE auto_generated_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE auto_generated_bill_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_generation_batches ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for auto_generated_bills
CREATE POLICY "Users can view bills for their societies" 
  ON auto_generated_bills 
  FOR SELECT 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create bills for their societies" 
  ON auto_generated_bills 
  FOR INSERT 
  WITH CHECK (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update bills for their societies" 
  ON auto_generated_bills 
  FOR UPDATE 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

-- Create RLS policies for bill charges
CREATE POLICY "Users can view bill charges for their societies" 
  ON auto_generated_bill_charges 
  FOR SELECT 
  USING (
    bill_id IN (
      SELECT id FROM auto_generated_bills 
      WHERE society_id IN (
        SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create bill charges for their societies" 
  ON auto_generated_bill_charges 
  FOR INSERT 
  WITH CHECK (
    bill_id IN (
      SELECT id FROM auto_generated_bills 
      WHERE society_id IN (
        SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
      )
    )
  );

-- Create RLS policies for generation batches
CREATE POLICY "Users can view generation batches for their societies" 
  ON bill_generation_batches 
  FOR SELECT 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create generation batches for their societies" 
  ON bill_generation_batches 
  FOR INSERT 
  WITH CHECK (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update generation batches for their societies" 
  ON bill_generation_batches 
  FOR UPDATE 
  USING (
    society_id IN (
      SELECT society_id FROM society_members WHERE auth_user_id = auth.uid()
    )
  );
