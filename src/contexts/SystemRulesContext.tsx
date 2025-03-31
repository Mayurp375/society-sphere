
import React, { createContext, useContext, ReactNode } from 'react';
import { useSystemRules } from '@/hooks/useSystemRules';
import { SystemRules } from '@/lib/types';

// Create a context for system rules
interface SystemRulesContextType {
  rules: SystemRules;
  isLoading: boolean;
  canCreateBranch: (userRole: string) => boolean;
  canCreateSociety: (userRole: string) => boolean;
  canAssignManager: (userRole: string) => boolean;
  canAddMember: (userRole: string) => boolean;
  getMaxManagersPerSociety: () => number;
  getMaxSocietiesPerManager: () => number;
  getMaxAdminsPerBranch: () => number;
}

const SystemRulesContext = createContext<SystemRulesContextType | undefined>(undefined);

// Provider component
export const SystemRulesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const systemRules = useSystemRules();

  return (
    <SystemRulesContext.Provider value={systemRules}>
      {children}
    </SystemRulesContext.Provider>
  );
};

// Hook to use the system rules context
export const useSystemRulesContext = () => {
  const context = useContext(SystemRulesContext);
  if (context === undefined) {
    throw new Error('useSystemRulesContext must be used within a SystemRulesProvider');
  }
  return context;
};
