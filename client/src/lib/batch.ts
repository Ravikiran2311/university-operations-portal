import type { BatchInput } from "@shared/validation";
import type { Batch } from "@/types";

function toNumberOrNull(value: string | null): number | null {
  return value === null ? null : Number(value);
}

/** Batch fee fields come back from Postgres numeric columns as strings; forms need numbers. */
export function batchToFormValues(batch: Batch): BatchInput {
  return {
    year: batch.year,
    isActive: batch.isActive,
    eligibility: batch.eligibility,
    courses: batch.courses,
    specializations: batch.specializations,
    intakeMin: batch.intakeMin,
    intakeMax: batch.intakeMax,
    applicationProcess: batch.applicationProcess,
    admissionStatus: batch.admissionStatus,
    registrationFee: toNumberOrNull(batch.registrationFee),
    hostelFee: toNumberOrNull(batch.hostelFee),
    transportationFee: toNumberOrNull(batch.transportationFee),
    otherFees: toNumberOrNull(batch.otherFees),
    scholarshipInfo: batch.scholarshipInfo,
    totalAcademicFees: toNumberOrNull(batch.totalAcademicFees),
    tuitionFee: toNumberOrNull(batch.tuitionFee),
    upskillingFees: toNumberOrNull(batch.upskillingFees),
    firstSemesterFees: toNumberOrNull(batch.firstSemesterFees),
    feeRelatedRemarks: batch.feeRelatedRemarks,
  };
}
