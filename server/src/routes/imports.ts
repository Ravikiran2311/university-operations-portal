import { Router } from "express";
import fs from "node:fs";
import ExcelJS from "exceljs";
import { and, desc, eq, ilike } from "drizzle-orm";
import { db } from "../db/index.js";
import { states, universities, batches, excelImports, notes } from "../db/schema.js";
import { UNIVERSITY_STATUSES, importCommitSchema } from "../../../shared/validation.js";
import { requireAuth, requireEdit, requireRole } from "../middleware/auth.js";
import { importUpload } from "../lib/upload.js";
import { CANONICAL_FIELDS, parseWorkbook } from "../lib/excelImport.js";
import { logActivity } from "../lib/activity.js";

const router = Router();
router.use(requireAuth);

router.get("/", requireRole("super_admin", "operations_admin"), async (_req, res) => {
  const rows = await db.select().from(excelImports).orderBy(excelImports.createdAt);
  res.json(rows.reverse());
});

// Removes the history entry (and its stored file, if still on disk) — this
// does not revert any data the import already wrote, only the log record.
router.delete("/:id", requireRole("super_admin"), async (req, res) => {
  const [row] = await db.delete(excelImports).where(eq(excelImports.id, req.params.id)).returning();
  if (!row) return res.status(404).json({ message: "Import not found" });
  fs.unlink(row.filePath, () => {});
  res.json({ ok: true });
});

// A blank starter workbook: one header row using our preferred label for
// each recognized field, plus one filled-in example row. Any of a field's
// known aliases works too — this is just the friendliest default to hand
// someone filling the sheet out from scratch.
router.get("/template", requireEdit("import"), async (_req, res) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Universities");
  const headers = CANONICAL_FIELDS.map((f) => f.label);
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((col) => {
    col.width = 24;
  });

  const exampleByKey: Record<string, string | number> = {
    name: "Vignan University",
    code: "VIG001",
    state: "Andhra Pradesh",
    district: "Guntur",
    location: "Guntur",
    website: "https://www.vignan.ac.in",
    campusAddress: "Guntur, Andhra Pradesh",
    campusTourLink: "https://www.vignan.ac.in/campus-tour",
    videoByte: "https://www.vignan.ac.in/video",
    universityType: "Private",
    universityRelationsId: "UR-1001",
    status: "active",
    year: 2026,
    eligibility: "10+2 with PCM, minimum 60% aggregate",
    courses: "B.Tech CSE, B.Tech ECE",
    specializations: "AI & ML, Data Science",
    intakeMin: 120,
    intakeMax: 180,
    applicationProcess: "Online application followed by entrance test",
    admissionStatus: "Open",
    registrationFee: 1500,
    hostelFee: 85000,
    transportationFee: 25000,
    otherFees: 5000,
    scholarshipInfo: "Merit-based scholarships up to 50% tuition waiver",
    totalAcademicFees: 800000,
    tuitionFee: 800000,
    upskillingFees: 0,
    firstSemesterFees: 145000,
    feeRelatedRemarks: "Fees subject to annual revision",
  };
  sheet.addRow(CANONICAL_FIELDS.map((f) => exampleByKey[f.key] ?? ""));

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="university-import-template.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

router.post("/preview", requireEdit("import"), importUpload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "A .xlsx file is required" });

  const { headers, rows, mapping } = await parseWorkbook(req.file.path);
  if (headers.length === 0) {
    return res.status(400).json({ message: "The sheet appears to be empty" });
  }

  const [importRecord] = await db
    .insert(excelImports)
    .values({
      uploadedBy: req.user!.id,
      fileName: req.file.originalname,
      filePath: req.file.path,
      status: "pending",
    })
    .returning();

  res.json({
    importId: importRecord.id,
    headers,
    mapping,
    preview: rows.slice(0, 10),
    totalRows: rows.length,
    canonicalFields: CANONICAL_FIELDS.map((f) => ({ key: f.key, label: f.label, target: f.target })),
  });
});

function toNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function toText(value: unknown): string | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  return String(value).trim();
}

function normalizeStatus(value: unknown): (typeof UNIVERSITY_STATUSES)[number] | undefined {
  const text = toText(value)?.toLowerCase();
  return UNIVERSITY_STATUSES.find((s) => s === text);
}

// Most real-world sheets we've seen don't include a university code column
// at all, so code is optional on import — this derives a short readable one
// from the name (e.g. "Vignan University" -> "VIG") and disambiguates
// against whatever already exists.
async function generateUniversityCode(name: string): Promise<string> {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
  const prefix = (letters.slice(0, 3) || "UNI").padEnd(3, "X");
  for (let attempt = 0; attempt < 20; attempt++) {
    const suffix = String(Math.floor(Math.random() * 900) + 100);
    const candidate = `${prefix}${suffix}`;
    const [existing] = await db.select().from(universities).where(eq(universities.code, candidate)).limit(1);
    if (!existing) return candidate;
  }
  return `${prefix}${Date.now().toString().slice(-6)}`;
}

const UNIVERSITY_TEXT_FIELDS = [
  "name",
  "code",
  "state",
  "district",
  "location",
  "website",
  "campusAddress",
  "universityType",
  "universityRelationsId",
] as const;

const BATCH_TEXT_FIELDS = [
  "eligibility",
  "courses",
  "specializations",
  "applicationProcess",
  "admissionStatus",
  "feeRelatedRemarks",
] as const;

const BATCH_NUMBER_FIELDS = [
  "intakeMin",
  "intakeMax",
  "registrationFee",
  "hostelFee",
  "transportationFee",
  "otherFees",
  "totalAcademicFees",
  "tuitionFee",
  "upskillingFees",
  "firstSemesterFees",
] as const;

router.post("/commit", requireEdit("import"), async (req, res) => {
  const parsed = importCommitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });
  const { importId, mapping } = parsed.data;

  const [importRecord] = await db.select().from(excelImports).where(eq(excelImports.id, importId)).limit(1);
  if (!importRecord) return res.status(404).json({ message: "Import not found" });
  if (importRecord.status !== "pending") {
    return res.status(400).json({ message: "This import has already been processed" });
  }

  const { rows } = await parseWorkbook(importRecord.filePath);

  // header -> canonical key, inverted for quick lookup while walking each row
  const headerByCanonicalKey = new Map<string, string>();
  for (const [header, key] of Object.entries(mapping)) {
    if (key) headerByCanonicalKey.set(key, header);
  }
  const get = (row: Record<string, string | number | null>, key: string) => {
    const header = headerByCanonicalKey.get(key);
    return header ? row[header] : undefined;
  };

  const knownStates = new Set((await db.select({ name: states.name }).from(states)).map((s) => s.name.toLowerCase()));

  let rowsProcessed = 0;
  let rowsFailed = 0;
  const errorLog: string[] = [];

  for (const [index, row] of rows.entries()) {
    const rowLabel = `Row ${index + 2}`; // account for header row
    try {
      const name = toText(get(row, "name"));
      const code = toText(get(row, "code"));
      if (!name && !code) {
        throw new Error("missing both University Name and University Code");
      }

      // Prefer matching by code when the sheet has one — it's unambiguous —
      // but most real sheets only have a name, so fall back to that.
      const [existing] = await db
        .select()
        .from(universities)
        .where(code ? ilike(universities.code, code) : ilike(universities.name, name!))
        .limit(1);

      const universityUpdate: Record<string, unknown> = {};
      for (const field of UNIVERSITY_TEXT_FIELDS) {
        const value = toText(get(row, field));
        if (value !== undefined) universityUpdate[field] = value;
      }

      // The "State" column is frequently filled in with a city/district by
      // mistake (we've seen this in real sheets) — writing that straight
      // into the state field silently corrupts filtering/reporting, so we
      // only accept values that match a known state and otherwise leave the
      // existing value alone, surfacing it as a warning instead.
      if (typeof universityUpdate.state === "string" && !knownStates.has(universityUpdate.state.toLowerCase())) {
        errorLog.push(`${rowLabel} (warning): "${universityUpdate.state}" is not a recognized state — left unchanged. Add it under Settings if it's valid.`);
        delete universityUpdate.state;
      }

      const status = normalizeStatus(get(row, "status"));
      if (status) universityUpdate.status = status;

      let universityId: string;
      if (existing) {
        universityId = existing.id;
        if (Object.keys(universityUpdate).length > 0) {
          await db
            .update(universities)
            .set({ ...universityUpdate, updatedAt: new Date() })
            .where(eq(universities.id, universityId));
        }
      } else {
        if (!name) {
          throw new Error("creating a new university requires at least a University Name");
        }
        const resolvedCode = code ?? (await generateUniversityCode(name));
        const [created] = await db
          .insert(universities)
          .values({ name, ...universityUpdate, code: resolvedCode, state: (universityUpdate.state as string) ?? "Unknown" })
          .returning();
        universityId = created.id;
      }

      const batchUpdate: Record<string, unknown> = {};
      for (const field of BATCH_TEXT_FIELDS) {
        const value = toText(get(row, field));
        if (value !== undefined) batchUpdate[field] = value;
      }
      for (const field of BATCH_NUMBER_FIELDS) {
        const value = toNumber(get(row, field));
        if (value !== undefined) batchUpdate[field] = String(value);
      }

      let year = toNumber(get(row, "year"));
      if (!year && Object.keys(batchUpdate).length > 0) {
        // Plenty of real sheets carry fee/eligibility/course data with no
        // "Batch Year" column at all. Rather than silently dropping that
        // data, fall back to the university's most recent existing batch,
        // or the current calendar year if it has none yet.
        const [latestBatch] = await db
          .select()
          .from(batches)
          .where(eq(batches.universityId, universityId))
          .orderBy(desc(batches.year))
          .limit(1);
        year = latestBatch?.year ?? new Date().getFullYear();
      }

      if (year && Object.keys(batchUpdate).length > 0) {
        const [existingBatch] = await db
          .select()
          .from(batches)
          .where(and(eq(batches.universityId, universityId), eq(batches.year, year)))
          .limit(1);

        if (existingBatch) {
          await db
            .update(batches)
            .set({ ...batchUpdate, updatedAt: new Date() })
            .where(eq(batches.id, existingBatch.id));
        } else {
          await db.insert(batches).values({ universityId, year, ...batchUpdate });
        }
      }

      const changedFields = [...Object.keys(universityUpdate), ...Object.keys(batchUpdate)];

      await logActivity({
        universityId,
        action: `Updated via Excel import (${importRecord.fileName})`,
        userId: req.user!.id,
      });

      // A plain-language note (not just the field-level activity log) so
      // every role — including Viewers, who can't see the raw diff-heavy
      // activity feed as easily — notices a bulk update happened.
      await db.insert(notes).values({
        universityId,
        type: "internal",
        content: `Bulk update via Excel import "${importRecord.fileName}"${
          changedFields.length ? ` — updated: ${changedFields.join(", ")}` : ""
        }${year ? ` (Batch ${year})` : ""}.`,
        createdBy: req.user!.id,
      });

      rowsProcessed += 1;
    } catch (err) {
      rowsFailed += 1;
      errorLog.push(`${rowLabel}: ${err instanceof Error ? err.message : "unknown error"}`);
    }
  }

  const [updated] = await db
    .update(excelImports)
    .set({
      status: rowsProcessed > 0 ? "completed" : "failed",
      rowsProcessed,
      rowsFailed,
      errorLog,
    })
    .where(eq(excelImports.id, importId))
    .returning();

  res.json(updated);
});

export default router;
