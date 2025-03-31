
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
  user_id: string;
  society_id: string;
  flat_number: string;
  phone: string;
  status: string;
  created_at: string | null;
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
