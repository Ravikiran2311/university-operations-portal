import ExcelJS from "exceljs";

export interface CanonicalField {
  key: string;
  label: string;
  aliases: string[];
  target: "university" | "batch";
}

// Each field lists the header variants we expect operations teams to actually
// use in the wild. normalizeHeader() collapses spacing/punctuation/case so
// "Total Intake (Min)", "Intake Min", "Min Intake" all resolve the same way.
export const CANONICAL_FIELDS: CanonicalField[] = [
  { key: "name", label: "University Name", aliases: ["university name", "name", "univ name", "college name"], target: "university" },
  { key: "code", label: "University Code", aliases: ["university code", "code", "univ code"], target: "university" },
  { key: "state", label: "State", aliases: ["state"], target: "university" },
  { key: "district", label: "District", aliases: ["district"], target: "university" },
  { key: "location", label: "Location", aliases: ["location", "city"], target: "university" },
  { key: "website", label: "Website", aliases: ["website", "url", "web", "external website link"], target: "university" },
  { key: "campusAddress", label: "Campus Address", aliases: ["campus address", "address"], target: "university" },
  { key: "campusTourLink", label: "Campus Tour Link", aliases: ["campus tour link", "campus tour video", "campus tour"], target: "university" },
  { key: "videoByte", label: "Video Byte", aliases: ["video byte", "videobyte link", "videobyte"], target: "university" },
  { key: "universityType", label: "University Type", aliases: ["university type", "type", "univ type"], target: "university" },
  { key: "universityRelationsId", label: "University Relations ID", aliases: ["university relations id", "relations id", "ur id", "uni relations id"], target: "university" },
  { key: "status", label: "Status", aliases: ["status", "university status"], target: "university" },
  { key: "year", label: "Batch Year", aliases: ["batch year", "year", "admission year", "batch"], target: "batch" },
  { key: "eligibility", label: "Eligibility", aliases: ["eligibility", "eligibility criteria"], target: "batch" },
  { key: "courses", label: "Courses", aliases: ["courses", "course", "course offered"], target: "batch" },
  { key: "specializations", label: "Specializations", aliases: ["specializations", "specialization"], target: "batch" },
  { key: "intakeMin", label: "Total Intake (Min)", aliases: ["total intake min", "intake min", "min intake", "minimum intake"], target: "batch" },
  { key: "intakeMax", label: "Total Intake (Max)", aliases: ["total intake max", "intake max", "max intake", "maximum intake"], target: "batch" },
  { key: "applicationProcess", label: "Application Process", aliases: ["application process"], target: "batch" },
  { key: "admissionStatus", label: "Admission Status", aliases: ["admission status"], target: "batch" },
  { key: "registrationFee", label: "Registration Fee", aliases: ["registration fee", "reg fee", "registration fees"], target: "batch" },
  { key: "hostelFee", label: "Hostel Fee", aliases: ["hostel fee", "hostel fees"], target: "batch" },
  { key: "transportationFee", label: "Transportation Fee", aliases: ["transportation fee", "transport fee"], target: "batch" },
  { key: "otherFees", label: "Other Fees", aliases: ["other fees", "misc fees"], target: "batch" },
  { key: "scholarshipInfo", label: "Scholarship Information", aliases: ["scholarship information", "scholarship info", "scholarship"], target: "batch" },
  { key: "totalAcademicFees", label: "Total Academic Fees (Tuition+Upskilling)", aliases: ["total academic fees tuition upskilling", "total academic fees"], target: "batch" },
  { key: "tuitionFee", label: "Tuition Fee", aliases: ["tuition fee", "tuition fees"], target: "batch" },
  { key: "upskillingFees", label: "Upskilling Fees", aliases: ["upskilling fees", "upskilling fee"], target: "batch" },
  { key: "firstSemesterFees", label: "First Semester Fees (excluding other fees)", aliases: ["first semester fees excluding other fees", "first semester fees"], target: "batch" },
  { key: "feeRelatedRemarks", label: "Fee Related Remarks", aliases: ["fee related remarks"], target: "batch" },
];

export function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .replace(/[_/\\.\-()+]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

/** Detects a canonical field key for each raw header, or null if unmatched. */
export function detectColumnMapping(headers: string[]): Record<string, string | null> {
  const mapping: Record<string, string | null> = {};
  for (const rawHeader of headers) {
    const normalized = normalizeHeader(rawHeader);
    let bestKey: string | null = null;

    // 1. exact alias match
    for (const field of CANONICAL_FIELDS) {
      if (field.aliases.includes(normalized)) {
        bestKey = field.key;
        break;
      }
    }

    // 2. fuzzy fallback: small edit distance against any alias
    if (!bestKey) {
      let bestDistance = Infinity;
      for (const field of CANONICAL_FIELDS) {
        for (const alias of field.aliases) {
          const distance = levenshtein(normalized, alias);
          const threshold = Math.max(2, Math.floor(alias.length * 0.2));
          if (distance <= threshold && distance < bestDistance) {
            bestDistance = distance;
            bestKey = field.key;
          }
        }
      }
    }

    mapping[rawHeader] = bestKey;
  }
  return mapping;
}

export interface ParsedSheet {
  headers: string[];
  rows: Record<string, string | number | null>[];
  mapping: Record<string, string | null>;
}

function richTextToString(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "richText" in value) {
    return (value as { richText: { text: string }[] }).richText.map((r) => r.text).join("");
  }
  return null;
}

function cellToPrimitive(value: ExcelJS.CellValue): string | number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "boolean") return String(value);
  if (typeof value === "object") {
    // Hyperlink cells: { text: string | {richText}, hyperlink: string } — prefer
    // the rendered text (e.g. "Course Page"), falling back to the URL itself
    // when the display text is blank/whitespace, since that's still useful data.
    if ("hyperlink" in value) {
      const text = richTextToString((value as { text?: unknown }).text)?.trim();
      return text || (value as { hyperlink: string }).hyperlink;
    }
    if ("richText" in value) return richTextToString(value);
    if ("text" in value) {
      const text = richTextToString((value as { text?: unknown }).text);
      if (text !== null) return text;
    }
    if ("result" in value) {
      const result = (value as { result: unknown }).result;
      return typeof result === "string" || typeof result === "number" ? result : null;
    }
    return null; // unresolved formula or other wrapper with nothing usable
  }
  return value;
}

function readGrid(worksheet: ExcelJS.Worksheet): (string | number | null)[][] {
  const grid: (string | number | null)[][] = [];
  worksheet.eachRow({ includeEmpty: true }, (row) => {
    const values: (string | number | null)[] = [];
    row.eachCell({ includeEmpty: true }, (cell) => {
      values.push(cellToPrimitive(cell.value));
    });
    grid.push(values);
  });
  return grid;
}

function scoreHeaderRow(row: (string | number | null)[]): number {
  let score = 0;
  for (const cell of row) {
    if (cell === null || cell === undefined || cell === "") continue;
    const normalized = normalizeHeader(String(cell));
    if (CANONICAL_FIELDS.some((f) => f.aliases.includes(normalized))) score += 1;
  }
  return score;
}

/**
 * Real-world workbooks often have a title/instructions banner before the
 * real header row, and the sheet we actually want isn't always the first
 * one (e.g. a "Read Me" sheet placed first). We score the first several
 * rows of every sheet by how many cells look like a recognized column
 * name, and use the best-scoring sheet+row as our header row.
 */
function selectBestSheetAndHeaderRow(
  workbook: ExcelJS.Workbook,
  maxScan = 10
): { worksheet: ExcelJS.Worksheet; headerRowIndex: number } | null {
  let best: { worksheet: ExcelJS.Worksheet; headerRowIndex: number; score: number } | null = null;
  for (const worksheet of workbook.worksheets) {
    for (let r = 1; r <= Math.min(maxScan, worksheet.rowCount); r++) {
      const values: (string | number | null)[] = [];
      worksheet.getRow(r).eachCell({ includeEmpty: true }, (cell) => values.push(cellToPrimitive(cell.value)));
      const score = scoreHeaderRow(values);
      if (!best || score > best.score) {
        best = { worksheet, headerRowIndex: r - 1, score };
      }
    }
  }
  // Require at least 2 recognized columns to trust auto-detection.
  if (!best || best.score < 2) {
    return workbook.worksheets[0] ? { worksheet: workbook.worksheets[0], headerRowIndex: 0 } : null;
  }
  return best;
}

export async function parseWorkbook(filePath: string): Promise<ParsedSheet> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const selection = selectBestSheetAndHeaderRow(workbook);
  if (!selection) return { headers: [], rows: [], mapping: {} };
  const { worksheet, headerRowIndex } = selection;

  const grid = readGrid(worksheet);
  const headerRow = grid[headerRowIndex] ?? [];

  const headers: string[] = [];
  const columnIndexes: number[] = [];
  headerRow.forEach((cell, index) => {
    if (cell !== null && cell !== undefined && String(cell).trim() !== "") {
      headers.push(String(cell).trim());
      columnIndexes.push(index);
    }
  });

  // If nothing looks like a "name" column, the first column is often an
  // unlabeled or generically-labeled ("Column 1") identity column in
  // real-world exports — treat it as a low-confidence name guess so the
  // user sees *something* to confirm/override in the mapping preview,
  // instead of the row being silently unmatchable.
  const mapping = detectColumnMapping(headers);
  const hasNameMapping = Object.values(mapping).includes("name");
  if (!hasNameMapping && headers.length > 0) {
    const firstHeaderNormalized = normalizeHeader(headers[0]);
    if (firstHeaderNormalized === "" || /^column\s*\d*$/.test(firstHeaderNormalized)) {
      mapping[headers[0]] = "name";
    }
  }

  const rows: Record<string, string | number | null>[] = [];
  for (let r = headerRowIndex + 1; r < grid.length; r++) {
    const record: Record<string, string | number | null> = {};
    headers.forEach((header, i) => {
      record[header] = grid[r]?.[columnIndexes[i]] ?? null;
    });
    const hasData = Object.values(record).some((v) => v !== null && v !== "");
    if (hasData) rows.push(record);
  }

  return { headers, rows, mapping };
}

export interface FeeMatrixRow {
  feeComponent: string;
  amounts: Record<number, number>; // semesterNumber -> amount
}

export interface FeeMatrixResult {
  universityNameGuess: string | null;
  semesters: number[];
  rows: FeeMatrixRow[];
}

const SEMESTER_PATTERN = /^sem(?:ester)?\s*(\d+)$/;
const TOTAL_PAYABLE_PATTERN = /total.*payable/;
const FEE_COMPONENTS_HEADER_PATTERN = /fee\s*component/;

/**
 * Parses a fee sheet shaped like a matrix: a label column of fee components
 * (Tuition + Upskilling Fee, Registration Fees, ...) x semester columns
 * (Semester 1..N), with an optional leading university-name column and a
 * trailing computed Total column — rather than the flat header-row-per-record
 * shape parseWorkbook() expects.
 */
function detectFeeMatrixInGrid(grid: (string | number | null)[][]): FeeMatrixResult | null {
  let headerRowIndex = -1;
  let labelColIndex = -1;
  const semesterColumns: { colIndex: number; semesterNumber: number }[] = [];

  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    const detectedSemesters: { colIndex: number; semesterNumber: number }[] = [];
    let detectedLabelCol = -1;
    for (let c = 0; c < row.length; c++) {
      const normalized = normalizeHeader(String(row[c] ?? ""));
      const semesterMatch = normalized.match(SEMESTER_PATTERN);
      if (semesterMatch) {
        detectedSemesters.push({ colIndex: c, semesterNumber: Number(semesterMatch[1]) });
      } else if (FEE_COMPONENTS_HEADER_PATTERN.test(normalized)) {
        detectedLabelCol = c;
      }
    }
    if (detectedSemesters.length >= 2) {
      headerRowIndex = r;
      semesterColumns.push(...detectedSemesters);
      labelColIndex = detectedLabelCol !== -1 ? detectedLabelCol : Math.min(...detectedSemesters.map((s) => s.colIndex)) - 1;
      break;
    }
  }

  if (headerRowIndex === -1) return null;

  const rows: FeeMatrixRow[] = [];
  let endRowIndex = grid.length;
  for (let r = headerRowIndex + 1; r < grid.length; r++) {
    const label = String(grid[r]?.[labelColIndex] ?? "").trim();
    if (!label) continue;
    if (TOTAL_PAYABLE_PATTERN.test(normalizeHeader(label))) {
      endRowIndex = r;
      break;
    }
    const amounts: Record<number, number> = {};
    for (const { colIndex, semesterNumber } of semesterColumns) {
      const raw = grid[r]?.[colIndex];
      const amount = raw === null || raw === undefined || raw === "" ? 0 : Number(raw);
      amounts[semesterNumber] = Number.isFinite(amount) ? amount : 0;
    }
    rows.push({ feeComponent: label, amounts });
  }

  if (rows.length === 0) return null;

  // The university name typically lives in a merged cell to the left of the
  // label column, spanning the whole block — scan for the first non-empty
  // text value in that column across the block's row range.
  let universityNameGuess: string | null = null;
  if (labelColIndex > 0) {
    for (let r = headerRowIndex; r < endRowIndex; r++) {
      const value = grid[r]?.[labelColIndex - 1];
      if (value !== null && value !== undefined && String(value).trim()) {
        universityNameGuess = String(value).trim();
        break;
      }
    }
  }

  return {
    universityNameGuess,
    semesters: semesterColumns.map((s) => s.semesterNumber).sort((a, b) => a - b),
    rows,
  };
}

export async function parseFeeMatrix(filePath: string): Promise<FeeMatrixResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  for (const worksheet of workbook.worksheets) {
    const result = detectFeeMatrixInGrid(readGrid(worksheet));
    if (result) return result;
  }

  return { universityNameGuess: null, semesters: [], rows: [] };
}
