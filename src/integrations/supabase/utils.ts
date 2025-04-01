
import { supabase } from "./client";

/**
 * Helper function for filtering data by branch ID
 * This is a more type-safe implementation that avoids TypeScript errors
 */
export const filterByBranch = async <T>(
  tableName: string, 
  branchId: number | null,
  select: string = '*'
): Promise<{ data: T[] | null, error: any }> => {
  if (!branchId) {
    console.warn(`No branch ID provided for ${tableName} query`);
    return { data: [], error: null };
  }

  return await supabase
    .from(tableName)
    .select(select)
    .eq('branch_id', branchId);
};

/**
 * Helper function for filtering data by ID and branch
 */
export const getByIdAndBranch = async <T>(
  tableName: string,
  id: string,
  branchId: number | null,
  select: string = '*'
): Promise<{ data: T | null, error: any }> => {
  if (!branchId) {
    console.warn(`No branch ID provided for ${tableName} query`);
    return { data: null, error: null };
  }
  
  const { data, error } = await supabase
    .from(tableName)
    .select(select)
    .eq('id', id)
    .eq('branch_id', branchId)
    .maybeSingle();
  
  return { data, error };
};
