
import { supabase } from "./client";
import { TableName } from "./client";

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

  // Use a direct any type assertion to avoid excessive type instantiation
  const query = supabase
    .from(tableName) as any;
    
  const result = await query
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
  
  // Use a direct any type assertion to avoid excessive type instantiation
  const query = supabase
    .from(tableName) as any;
    
  const result = await query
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
 * This helps resolve type conflicts between boolean and number types
 */
export const getSocietyMemberFields = (member: any) => {
  // Convert fields that should be numbers from boolean if needed
  return {
    ...member,
    maintenance_charge: typeof member.maintenance_charge === 'boolean' 
      ? 0 
      : Number(member.maintenance_charge),
    parking_charges: typeof member.parking_charges === 'boolean' 
      ? 0 
      : Number(member.parking_charges),
    outstanding: typeof member.outstanding === 'boolean' 
      ? 0 
      : Number(member.outstanding)
  };
};

/**
 * Helper function to normalize society member data from database
 * This ensures all fields match the expected types in our application
 */
export const normalizeSocietyMember = (data: any) => {
  if (Array.isArray(data)) {
    return data.map(member => getSocietyMemberFields(member));
  }
  return getSocietyMemberFields(data);
};
