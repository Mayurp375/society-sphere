
// @ts-nocheck
import { supabase } from "./client";
import { TableName } from "./client";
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
 * Helper function for filtering data by branch ID
 * This is a more type-safe implementation that avoids TypeScript errors
 */
export const filterByBranch = async <T>(
  tableName: TableName, 
  branchId: number | null,
  select: string = '*'
) => {
  if (!branchId) {
    console.warn(`No branch ID provided for ${tableName} query`);
    return { data: [] as T[], error: null };
  }

  // Use a type assertion to avoid type errors
  const result = await supabase
    .from(tableName)
    .select(select)
    .eq('branch_id', branchId);
  
  // Use explicit type casting for the returned data
  return { 
    data: (result.data || []) as T[], 
    error: result.error 
  };
};

/**
 * Helper function for filtering data by ID and branch
 */
export const getByIdAndBranch = async <T>(
  tableName: TableName,
  id: string,
  branchId: number | null,
  select: string = '*'
) => {
  if (!branchId) {
    console.warn(`No branch ID provided for ${tableName} query`);
    return { data: null as T | null, error: null };
  }
  
  const result = await supabase
    .from(tableName)
    .select(select)
    .eq('id', id)
    .eq('branch_id', branchId)
    .maybeSingle();
  
  // Use explicit type casting for the returned data
  return { 
    data: result.data as T | null, 
    error: result.error 
  };
};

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
