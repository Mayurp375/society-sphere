
import { supabase } from "./client";
import { SocietyMember } from "@/lib/database.types"; 

// Extended interface for SocietyMember with auth_users property
export interface ExtendedSocietyMember extends SocietyMember {
  auth_users?: {
    name?: string;
    email?: string;
    phone?: string;
  };
}

/**
 * Helper function to get the proper type for society member fields
 * This ensures consistent number types for financial fields
 */
export const getSocietyMemberFields = (member: any): ExtendedSocietyMember => {
  const baseData = {
    ...member,
    maintenance_charge: typeof member.maintenance_charge === 'boolean' || member.maintenance_charge === undefined
      ? 0 
      : Number(member.maintenance_charge),
    parking_charges: typeof member.parking_charges === 'boolean' || member.parking_charges === undefined
      ? 0 
      : Number(member.parking_charges),
    outstanding: typeof member.outstanding === 'boolean' || member.outstanding === undefined
      ? 0 
      : Number(member.outstanding)
  } as ExtendedSocietyMember;
  
  // Preserve auth_users if it exists in the data
  if (member.auth_users) {
    baseData.auth_users = member.auth_users;
  }
  
  return baseData;
};

/**
 * Helper function to normalize society member data from database
 * This ensures all fields match the expected types in our application
 */
export const normalizeSocietyMember = (data: any): ExtendedSocietyMember | ExtendedSocietyMember[] => {
  if (Array.isArray(data)) {
    return data.map(member => getSocietyMemberFields(member));
  }
  return getSocietyMemberFields(data);
};
