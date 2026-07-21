import type { UniversityStatus } from "@shared/validation";

export const STATUS_VARIANT: Record<UniversityStatus, "success" | "neutral" | "danger"> = {
  active: "success",
  inactive: "neutral",
  closed: "danger",
};

export const STATUS_LABEL: Record<UniversityStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  closed: "Closed",
};
