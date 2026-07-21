import type { Role } from "../../../shared/validation.js";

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

/**
 * Single source of truth for who can edit what. Mirrored client-side in
 * client/src/hooks/usePermissions.ts — keep the two in sync.
 */
export function canEdit(role: Role, section: EditableSection): boolean {
  if (role === "super_admin") return true;
  if (role === "operations_admin") return section !== "users";
  if (role === "program_manager") return section === "notes";
  return false; // viewer
}
