
import { useSystemRules } from '@/hooks/useSystemRules';
import { supabase } from '@/integrations/supabase/client';

/**
 * Utility functions to validate business rules
 */
export const businessRuleValidation = {
  /**
   * Validates if a manager can be assigned to another society
   * @param managerId The ID of the manager
   * @returns True if the manager can be assigned, false otherwise
   */
  async canAssignManagerToSociety(managerId: string): Promise<boolean> {
    // Get the current count of societies assigned to this manager
    const { data, error, count } = await supabase
      .from('societies')
      .select('id', { count: 'exact' })
      .eq('manager_id', managerId);

    if (error) {
      console.error('Error checking manager societies:', error);
      return false;
    }

    // Maximum societies per manager is 4
    return (count || 0) < 4;
  },

  /**
   * Validates if another manager can be assigned to a society
   * @param societyId The ID of the society
   * @returns True if another manager can be assigned, false otherwise
   */
  async canAssignManagerToExistingSociety(societyId: string): Promise<boolean> {
    // Since the rule is one manager per society, we just check if the society
    // already has a manager assigned
    const { data, error } = await supabase
      .from('societies')
      .select('manager_id')
      .eq('id', societyId)
      .single();

    if (error) {
      console.error('Error checking society manager:', error);
      return false;
    }

    // If manager_id is null, a manager can be assigned
    return data.manager_id === null;
  },

  /**
   * Validates if another admin can be assigned to a branch
   * @param branchId The ID of the branch
   * @returns True if another admin can be assigned, false otherwise
   */
  async canAssignAdminToBranch(branchId: number): Promise<boolean> {
    // Get the current count of admins assigned to this branch
    const { data, error, count } = await supabase
      .from('auth_users')
      .select('id', { count: 'exact' })
      .eq('branch_id', branchId)
      .eq('role', 'ADMIN');

    if (error) {
      console.error('Error checking branch admins:', error);
      return false;
    }

    // Maximum admins per branch is 3
    return (count || 0) < 3;
  }
};
