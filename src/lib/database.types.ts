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
  name?: string;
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
