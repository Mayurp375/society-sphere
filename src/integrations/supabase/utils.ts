
import { supabase } from "./client";

// Import the TableName type for consistency with client.ts
type TableName = 'auth_users' | 'branches' | 'contacts' | 'societies' | 'events' | 'society_members' | 'tickets' | 'society_charges';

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

  return await supabase
    .from(tableName)
    .select(select)
    .eq('branch_id', branchId) as unknown as Promise<{ data: T[], error: any }>;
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
  
  return { data: result.data as T | null, error: result.error };
};
