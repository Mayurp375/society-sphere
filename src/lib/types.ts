
export enum UserRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  MANAGER = "MANAGER",
  SCT = "SCT",
  COMMITTEE = "COMMITTEE",
  MEMBER = "MEMBER"
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  societyId?: string;
}

export type AccessLevel = "full" | "custom" | "none";

export interface Branch {
  id: number;
  name: string;
  client_name: string | null;
  status: 'active' | 'inactive';
  purchase_date: string | null;
  expiry_date: string | null;
  package: string[] | null;
  configuration?: {
    userTypes: Record<Exclude<UserRole, UserRole.SUPER_ADMIN>, AccessLevel>;
    features: Record<string, boolean>;
    package?: string[];
  };
}

// Rules and constraints for entities as defined in the requirements
export interface SystemRules {
  branches: {
    max_branches: 'n'; // Unlimited branches
    created_by: 'superadmin';
  };
  branch: {
    max_admins: 3;
    admins_assigned_by: 'superadmin';
  };
  society: {
    created_by: 'admin';
    max_managers_per_society: 1;
    max_societies_per_manager: 4;
  };
  manager: {
    added_by: 'admin';
    assigned_societies: 'up to 4';
  };
  members: {
    added_by: 'admin';
    types: ['SCT', 'Committee', 'Regular Member'];
    assigned_per_society: 'as needed';
  };
}

// Default system rules
export const DEFAULT_SYSTEM_RULES: SystemRules = {
  branches: {
    max_branches: 'n',
    created_by: 'superadmin'
  },
  branch: {
    max_admins: 3,
    admins_assigned_by: 'superadmin'
  },
  society: {
    created_by: 'admin',
    max_managers_per_society: 1,
    max_societies_per_manager: 4
  },
  manager: {
    added_by: 'admin',
    assigned_societies: 'up to 4'
  },
  members: {
    added_by: 'admin',
    types: ['SCT', 'Committee', 'Regular Member'],
    assigned_per_society: 'as needed'
  }
};
