
import { DEFAULT_SYSTEM_RULES, SystemRules } from '@/lib/types';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook to access the system rules for user roles and permissions
 */
export const useSystemRules = () => {
  const [rules, setRules] = useState<SystemRules>(DEFAULT_SYSTEM_RULES);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // In the future, we could load custom rules from a configuration table in the database
    // For now we just use the default rules
    setIsLoading(false);
  }, []);

  // Functions to check against business rules
  const canCreateBranch = (userRole: string): boolean => {
    return userRole === 'SUPER_ADMIN';
  };

  const canCreateSociety = (userRole: string): boolean => {
    return userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';
  };

  const canAssignManager = (userRole: string): boolean => {
    return userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';
  };

  const canAddMember = (userRole: string): boolean => {
    return userRole === 'ADMIN' || userRole === 'MANAGER' || userRole === 'SUPER_ADMIN';
  };

  const getMaxManagersPerSociety = (): number => {
    return rules.society.max_managers_per_society;
  };

  const getMaxSocietiesPerManager = (): number => {
    return rules.society.max_societies_per_manager;
  };

  const getMaxAdminsPerBranch = (): number => {
    return rules.branch.max_admins;
  };

  return {
    rules,
    isLoading,
    canCreateBranch,
    canCreateSociety,
    canAssignManager,
    canAddMember,
    getMaxManagersPerSociety,
    getMaxSocietiesPerManager,
    getMaxAdminsPerBranch
  };
};
