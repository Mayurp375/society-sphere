
// User roles in the system
export enum UserRole {
  SUPER_ADMIN = "super_admin",
  ADMIN = "admin",
  MANAGER = "manager",
  SCT = "sct",
  COMMITTEE = "committee",
  MEMBER = "member"
}

// Access level for user types in branch configuration
export type AccessLevel = "full" | "custom" | "none";

// Branch interface
export interface Branch {
  id: number; // Changed from string to number to match Supabase
  name: string;
  clientName?: string;
  status: "active" | "inactive";
  purchase_date?: string;
  expiry_date?: string;
  package: string[];
  configuration?: {
    userTypes: Record<Exclude<UserRole, "super_admin">, AccessLevel>;
    features: Record<string, boolean>;
    package: string[];
    purchaseDate?: string;
    expiryDate?: string;
  };
}
