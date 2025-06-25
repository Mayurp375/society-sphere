
import { SocietyMember, Timesheet, OwnershipHistory, Attendance } from "@/lib/database.types"; 

// Extended interface for SocietyMember with auth_users property
export interface ExtendedSocietyMember extends SocietyMember {
  auth_users?: {
    name?: string;
    email?: string;
    phone?: string;
  };
}

// Extended interfaces for other types used in components
export interface ExtendedOwnershipHistory extends OwnershipHistory {
  // All properties from OwnershipHistory are already included
}

export interface ExtendedAttendance extends Attendance {
  // All properties from Attendance are already included
}

export interface ExtendedTimesheet extends Timesheet {
  manager_name?: string;
}

/**
 * Helper function to get the proper type for society member fields
 * This ensures consistent number types for financial fields
 */
export const getSocietyMemberFields = (member: any): ExtendedSocietyMember => {
  const baseData = {
    ...member,
    // These fields are booleans in the database but we need to handle them properly
    maintenance_charge: typeof member.maintenance_charge === 'boolean' 
      ? member.maintenance_charge 
      : Boolean(member.maintenance_charge),
    parking_charges: typeof member.parking_charges === 'boolean' 
      ? member.parking_charges 
      : Boolean(member.parking_charges),
    outstanding: typeof member.outstanding === 'boolean' 
      ? member.outstanding 
      : Boolean(member.outstanding)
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
