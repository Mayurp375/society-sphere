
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

  // Use a more direct approach to avoid excessive type instantiation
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
  
  // Use a simpler approach with explicit casting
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
