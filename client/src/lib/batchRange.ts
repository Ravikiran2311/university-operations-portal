/** Batches span a fixed 4-year program, e.g. 2025 -> "2025-2029". */
export const BATCH_PROGRAM_LENGTH = 4;

export function formatBatchRange(startYear: number): string {
  return `${startYear}-${startYear + BATCH_PROGRAM_LENGTH}`;
}

/** Selectable admission-start years, most relevant window around today. */
export function getBatchStartYearOptions(): number[] {
  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = currentYear - 2; y <= currentYear + 5; y++) {
    years.push(y);
  }
  return years;
}
