export type Role = "patient" | "doctor" | "donor" | "ngo" | "admin";

export interface User {
  id: string;
  email: string;
  role: Role;
  requested_role?: "doctor" | "donor" | "ngo" | "admin" | null;
}
