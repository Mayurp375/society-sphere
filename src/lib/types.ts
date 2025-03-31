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
  societyId?: string; // This exists but wasn't properly typed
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
