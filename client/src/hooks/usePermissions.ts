import type { Role } from "@shared/validation";
import { useAuth } from "@/hooks/useAuth";

export type EditableSection =
  | "university"
  | "batch"
  | "fees"
  | "campus"
  | "contacts"
  | "documents"
  | "notes"
  | "users"
  | "settings"
  | "import";

/** Mirrors server/src/lib/permissions.ts canEdit() — keep the two in sync. */
export function canEdit(role: Role, section: EditableSection): boolean {
  if (role === "super_admin") return true;
  if (role === "operations_admin") return section !== "users";
  if (role === "program_manager") return section === "notes";
  return false;
}

export function usePermissions() {
  const { user } = useAuth();
  return {
    role: user?.role ?? null,
    canEdit: (section: EditableSection) => (user ? canEdit(user.role, section) : false),
    isSuperAdmin: user?.role === "super_admin",
    isAdmin: user?.role === "super_admin" || user?.role === "operations_admin",
  };
}
