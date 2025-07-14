export interface Society {
  id: string;
  name: string;
  address: string;
  manager_id: string | null;
  branch_id: number | null;
  created_at: string | null;
  status: string;
}

export interface SocietyMember {
  id: string;
  user_id: string | null;
  society_id: string;
  flat_number: string;
  phone: string;
  status: string;
  created_at: string | null;
  email?: string | null;
  flat_owner_name?: string | null;
  wing_building_no?: string | null;
  flat_type?: string | null;
  flat_area_sqft?: number | null;
  four_wheelers?: number | null;
  has_maid?: boolean | null;
  has_pet?: boolean | null;
  has_share_certificate?: boolean | null;
  member_type?: string | null;
  owner_contact?: string | null;
  tenant_contact?: string | null;
  tenant_name?: string | null;
  two_wheelers?: number | null;
  stilt?: boolean | null;
  remarks?: string | null;
  has_rent_agreement?: boolean | null;
  has_police_verification?: boolean | null;
  has_noc?: boolean | null;
  has_id_proof?: boolean | null;
  has_electricity_bill?: boolean | null;
  has_property_tax?: boolean | null;
  has_maintenance_receipt?: boolean | null;
  maintenance_charge: number;
  parking_charges: number;
  outstanding: number;
  name?: string;
  auth_user_id?: string | null;
  registration_number?: string | null;
  updated_at?: string | null;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  society_id: string | null;
  location: string;
  start_date: string;
  end_date: string;
  status: string;
  created_by: string;
  created_at: string | null;
  updated_at: string | null;
  recipients: string[] | null;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  society_id: string | null;
  created_by: string;
  assigned_to: string | null;
  created_at: string | null;
  updated_at: string | null;
  location_of_issue?: string | null;
  wing_no?: string | null;
  flat_no?: string | null;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  type: string;
  designation?: string;
  address?: string;
  society_id?: string;
  is_emergency: boolean;
  created_by?: string;
  created_at?: string;
}

export interface SocietyCharge {
  id: string;
  society_id: string;
  maintenance_charge: number;
  stilt_charge: number;
  parking_charge: number;
  fine_charge: number;
  outstanding_charge: number;
  created_at?: string;
  updated_at?: string;
}

export interface FamilyMember {
  id: string;
  society_member_id: string;
  name: string;
  age: number;
  sex: string;
  relation: string;
  created_at?: string;
}

export interface OwnershipHistory {
  id: string;
  society_member_id: string;
  owner_name: string;
  buying_date: string;
  transfer_date?: string | null;
  has_documents: boolean;
  created_at?: string;
}

export interface RoleHistory {
  id: string;
  society_member_id: string;
  role: string;
  date: string;
  remarks?: string | null;
  created_at?: string;
}

export interface MaintenanceRequest {
  id: string;
  society_id: string;
  flat_number: string | null;
  title: string;
  description: string;
  type: 'repair' | 'complaint' | 'service';
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  assigned_to: string | null;
  created_by: string;
  created_at?: string;
  updated_at?: string | null;
  completion_date?: string | null;
  wing_building_no?: string | null;
  location_of_issue?: string | null;
}

export interface AnnualMaintenanceContract {
  id: string;
  society_id: string;
  vendor_name: string;
  service_type: string;
  description: string;
  start_date: string;
  end_date: string;
  contract_value: number;
  payment_terms: string | null;
  status: 'active' | 'expired' | 'pending_renewal';
  contact_person: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  created_by: string;
  created_at?: string;
  updated_at?: string | null;
  document_url?: string | null;
}

export interface Transaction {
  id: string;
  society_id: string;
  amount: number;
  type: 'income' | 'expense';
  description: string;
  category: string;
  transaction_date: string;
  created_by: string;
  created_at?: string;
  updated_at?: string | null;
  reference_number?: string | null;
  payment_method?: string | null;
}

export interface Timesheet {
  id: string;
  user_id: string;
  date: string;
  hours_worked: number;
  tasks_completed: string;
  status: 'pending' | 'approved' | 'rejected';
  comments: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface Attendance {
  id: string;
  user_id: string;
  date: string;
  clock_in: string | null;
  clock_out: string | null;
  status: 'present' | 'absent' | 'half-day' | 'leave';
  created_at: string | null;
  total_minutes_worked?: number;
  multiple_entries?: boolean;
  notes?: string; // Added notes field for tracking special circumstances
}

export interface DocumentRange {
  id: string;
  society_id: string;
  document_type: string;
  start_number: string;
  end_number: string;
  created_at?: string;
  updated_at?: string;
}

export interface DocumentVerification {
  id: string;
  society_member_id: string;
  document_type: string;
  verified: boolean;
  verification_date: string | null;
  verified_by: string | null;
  comments: string | null;
  created_at: string | null;
  updated_at: string | null;
  document_number?: string | null;
}

export interface AutoGeneratedBill {
  id: string;
  society_id: string;
  member_id: string;
  flat_number: string;
  wing_building_no?: string | null;
  bill_number: string;
  generation_month: string;
  bill_date: string;
  due_date: string;
  
  // Individual charge breakdown
  maintenance_charge?: number;
  parking_charge?: number;
  stilt_charge?: number;
  sinking_charge?: number;
  repairing_charge?: number;
  fine_charge?: number;
  outstanding_amount?: number;
  interest_amount?: number;
  custom_charges?: Record<string, unknown>;
  
  // Total amounts
  total_amount: number;
  paid_amount?: number;
  balance_amount?: number;
  
  // Bill status and metadata
  status: 'generated' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  payment_status?: 'pending' | 'partial' | 'paid';
  
  // Generation metadata
  generated_by: string;
  generation_batch_id?: string | null;
  generation_settings_id?: string | null;
  
  // Timestamps
  created_at?: string;
  updated_at?: string;
  sent_at?: string | null;
  paid_at?: string | null;
  
  // Additional metadata
  notes?: string | null;
  payment_reference?: string | null;
  metadata?: Record<string, unknown>;
}

export interface AutoGeneratedBillCharge {
  id: string;
  bill_id: string;
  charge_type: string;
  charge_name: string;
  amount: number;
  calculation_basis?: string | null;
  calculation_value?: number | null;
  notes?: string | null;
  created_at?: string;
}

export interface BillGenerationBatch {
  id: string;
  society_id: string;
  generation_month: string;
  batch_name: string;
  total_bills_generated?: number;
  total_amount?: number;
  status: 'in_progress' | 'completed' | 'failed';
  generated_by: string;
  generation_settings_id?: string | null;
  started_at?: string;
  completed_at?: string | null;
  error_message?: string | null;
  metadata?: Record<string, unknown>;
  created_at?: string;
}

export interface FlatBill {
  id: string;
  society_id: string;
  flat_number: string;
  wing_building_no?: string | null;
  member_id?: string | null;
  bill_month: string;
  category: string;
  particulars: string;
  amount: number;
  description?: string | null;
  status: 'pending' | 'paid' | 'cancelled';
  created_by: string;
  created_at?: string;
  updated_at?: string;
  paid_at?: string | null;
  payment_reference?: string | null;
}

export interface MaintenanceFlatBill {
  id: string;
  maintenance_bill_id?: string | null;
  society_id: string;
  flat_number: string;
  wing_building_no?: string | null;
  particulars: string;
  amount: number;
  additional_notes?: string | null;
  created_by: string;
  created_at?: string;
  updated_at?: string;
  bill_month?: string | null;
  status?: 'pending' | 'paid' | 'cancelled' | null;
  bill_number?: string | null;
}

export interface MaintenanceSocietyBill {
  id: string;
  maintenance_bill_id?: string | null;
  society_id: string;
  particulars: string;
  amount: number;
  additional_notes?: string | null;
  created_by: string;
  created_at?: string;
  updated_at?: string;
  bill_month?: string | null;
  status?: 'pending' | 'paid' | 'cancelled' | null;
  bill_number?: string | null;
}

export interface Database {
  public: {
    Tables: {
      society: {
        Row: Society;
        Insert: Omit<Society, 'id' | 'created_at'>;
        Update: Partial<Omit<Society, 'id' | 'created_at'>>;
      };
      
      society_member: {
        Row: SocietyMember;
        Insert: Omit<SocietyMember, 'id' | 'created_at'>;
        Update: Partial<Omit<SocietyMember, 'id' | 'created_at'>>;
      };
      
      event: {
        Row: Event;
        Insert: Omit<Event, 'id' | 'created_at'>;
        Update: Partial<Omit<Event, 'id' | 'created_at'>>;
      };
      
      ticket: {
        Row: Ticket;
        Insert: Omit<Ticket, 'id' | 'created_at'>;
        Update: Partial<Omit<Ticket, 'id' | 'created_at'>>;
      };
      
      contact: {
        Row: Contact;
        Insert: Omit<Contact, 'id' | 'created_at'>;
        Update: Partial<Omit<Contact, 'id' | 'created_at'>>;
      };
      
      society_charge: {
        Row: SocietyCharge;
        Insert: Omit<SocietyCharge, 'id' | 'created_at'>;
        Update: Partial<Omit<SocietyCharge, 'id' | 'created_at'>>;
      };
      
      family_members: {
        Row: FamilyMember;
        Insert: Omit<FamilyMember, 'id' | 'created_at'>;
        Update: Partial<Omit<FamilyMember, 'id' | 'created_at'>>;
      };
      
      ownership_history: {
        Row: OwnershipHistory;
        Insert: Omit<OwnershipHistory, 'id' | 'created_at'>;
        Update: Partial<Omit<OwnershipHistory, 'id' | 'created_at'>>;
      };
      
      role_history: {
        Row: RoleHistory;
        Insert: Omit<RoleHistory, 'id' | 'created_at'>;
        Update: Partial<Omit<RoleHistory, 'id' | 'created_at'>>;
      };
      
      maintenance_requests: {
        Row: MaintenanceRequest;
        Insert: Omit<MaintenanceRequest, 'id' | 'created_at'>;
        Update: Partial<Omit<MaintenanceRequest, 'id' | 'created_at'>>;
      };
      
      annual_maintenance_contracts: {
        Row: AnnualMaintenanceContract;
        Insert: Omit<AnnualMaintenanceContract, 'id' | 'created_at'>;
        Update: Partial<Omit<AnnualMaintenanceContract, 'id' | 'created_at'>>;
      };
      
      transactions: {
        Row: Transaction;
        Insert: Omit<Transaction, 'id' | 'created_at'>;
        Update: Partial<Omit<Transaction, 'id' | 'created_at'>>;
      };
      attendance: {
        Row: Attendance;
        Insert: Omit<Attendance, 'id' | 'created_at'>;
        Update: Partial<Omit<Attendance, 'id' | 'created_at'>>;
      };
      
      society_bank_accounts: {
        Row: {
          id: string;
          society_id: string;
          bank_name: string;
          account_number: string;
          account_holder_name: string;
          ifsc_code: string;
          account_type: 'savings' | 'current' | 'fd';
          branch_name: string;
          barcode_image?: string;
          upi_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Insert: Omit<{
          id: string;
          society_id: string;
          bank_name: string;
          account_number: string;
          account_holder_name: string;
          ifsc_code: string;
          account_type: 'savings' | 'current' | 'fd';
          branch_name: string;
          barcode_image?: string;
          upi_id?: string;
          created_at?: string;
          updated_at?: string;
        }, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<{
          id: string;
          society_id: string;
          bank_name: string;
          account_number: string;
          account_holder_name: string;
          ifsc_code: string;
          account_type: 'savings' | 'current' | 'fd';
          branch_name: string;
          barcode_image?: string;
          upi_id?: string;
          created_at?: string;
          updated_at?: string;
        }, 'id' | 'created_at' | 'updated_at'>>;
      };
      
      auto_generated_bills: {
        Row: AutoGeneratedBill;
        Insert: Omit<AutoGeneratedBill, 'id' | 'created_at' | 'updated_at' | 'balance_amount'>;
        Update: Partial<Omit<AutoGeneratedBill, 'id' | 'created_at' | 'updated_at' | 'balance_amount'>>;
      };
      
      auto_generated_bill_charges: {
        Row: AutoGeneratedBillCharge;
        Insert: Omit<AutoGeneratedBillCharge, 'id' | 'created_at'>;
        Update: Partial<Omit<AutoGeneratedBillCharge, 'id' | 'created_at'>>;
      };
      
      bill_generation_batches: {
        Row: BillGenerationBatch;
        Insert: Omit<BillGenerationBatch, 'id' | 'created_at'>;
        Update: Partial<Omit<BillGenerationBatch, 'id' | 'created_at'>>;
      };
      
      maintenance_flat_bill: {
        Row: MaintenanceFlatBill;
        Insert: Omit<MaintenanceFlatBill, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<MaintenanceFlatBill, 'id' | 'created_at' | 'updated_at'>>;
      };
      
      maintenance_society_bill: {
        Row: MaintenanceSocietyBill;
        Insert: Omit<MaintenanceSocietyBill, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<MaintenanceSocietyBill, 'id' | 'created_at' | 'updated_at'>>;
      };
    };
  };
}
