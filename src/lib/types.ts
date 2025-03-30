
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
}

export type AccessLevel = "full" | "custom" | "none";

export interface Branch {
  id: number;
  name: string;
  clientName: string;
  status: 'active' | 'inactive';
  purchase_date: string;
  expiry_date: string;
  package: string[];
  configuration?: {
    userTypes: Record<Exclude<UserRole, UserRole.SUPER_ADMIN>, AccessLevel>;
    features: Record<string, boolean>;
    package?: string[];
  };
}
