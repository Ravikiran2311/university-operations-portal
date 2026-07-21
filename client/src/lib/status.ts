import type { UniversityStatus } from "@shared/validation";

export const STATUS_VARIANT: Record<UniversityStatus, "success" | "neutral" | "warning"> = {
  active: "success",
  inactive: "neutral",
  onboarding: "warning",
};

export const STATUS_LABEL: Record<UniversityStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  onboarding: "Onboarding",
};
