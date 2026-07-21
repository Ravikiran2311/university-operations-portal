import { Router } from "express";
import fs from "node:fs";
import ExcelJS from "exceljs";
import { desc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { batches, semesterFeeItems, universities } from "../db/schema.js";
import { batchInputSchema, feeMatrixCommitSchema } from "../../../shared/validation.js";
import { requireAuth, requireEdit } from "../middleware/auth.js";
import { logActivity } from "../lib/activity.js";
import { importUpload } from "../lib/upload.js";
import { parseFeeMatrix } from "../lib/excelImport.js";

const router = Router();
router.use(requireAuth);

const NUMERIC_FEE_FIELDS = [
  "registrationFee",
  "hostelFee",
  "transportationFee",
  "otherFees",
  "totalAcademicFees",
  "tuitionFee",
  "upskillingFees",
  "firstSemesterFees",
] as const;

router.get("/", async (req, res) => {
  const { universityId } = req.query as Record<string, string | undefined>;
  const rows = universityId
    ? await db.select().from(batches).where(eq(batches.universityId, universityId)).orderBy(desc(batches.year))
    : await db
        .select({
          id: batches.id,
          universityId: batches.universityId,
          universityName: universities.name,
          year: batches.year,
          isActive: batches.isActive,
          admissionStatus: batches.admissionStatus,
        })
        .from(batches)
        .leftJoin(universities, eq(batches.universityId, universities.id))
        .orderBy(desc(batches.year));
  res.json(rows);
});

router.post("/", requireEdit("batch"), async (req, res) => {
  const parsed = batchInputSchema.safeParse(req.body);
  if (!parsed.success || !req.body.universityId) {
    return res.status(400).json({ message: "Invalid input" });
  }

  const [university] = await db
    .select()
    .from(universities)
    .where(eq(universities.id, req.body.universityId))
    .limit(1);
  if (!university) return res.status(404).json({ message: "University not found" });

  const insertValues: Record<string, unknown> = { ...parsed.data, universityId: university.id };
  for (const key of NUMERIC_FEE_FIELDS) {
    if (insertValues[key] !== undefined && insertValues[key] !== null) insertValues[key] = String(insertValues[key]);
  }

  const [row] = await db
    .insert(batches)
    .values(insertValues as typeof batches.$inferInsert)
    .returning();

  await logActivity({
    universityId: university.id,
    action: `Batch ${row.year} created`,
    userId: req.user!.id,
  });

  res.status(201).json(row);
});

router.patch("/:id", requireEdit("batch"), async (req, res) => {
  const parsed = batchInputSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });

  const [before] = await db.select().from(batches).where(eq(batches.id, req.params.id)).limit(1);
  if (!before) return res.status(404).json({ message: "Batch not found" });

  const values: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
  for (const key of NUMERIC_FEE_FIELDS) {
    if (values[key] !== undefined && values[key] !== null) values[key] = String(values[key]);
  }

  const [row] = await db.update(batches).set(values).where(eq(batches.id, req.params.id)).returning();

  for (const [field, newValue] of Object.entries(parsed.data)) {
    const oldValue = (before as Record<string, unknown>)[field];
    if (String(oldValue) !== String(newValue)) {
      await logActivity({
        universityId: before.universityId,
        action: `Batch ${before.year} ${field} updated`,
        field,
        oldValue: oldValue == null ? null : String(oldValue),
        newValue: newValue == null ? null : String(newValue),
        userId: req.user!.id,
      });
    }
  }

  res.json(row);
});

router.delete("/:id", requireEdit("batch"), async (req, res) => {
  const [row] = await db.delete(batches).where(eq(batches.id, req.params.id)).returning();
  if (!row) return res.status(404).json({ message: "Batch not found" });
  res.json({ ok: true });
});

router.get("/:batchId/fee-items", async (req, res) => {
  const rows = await db
    .select()
    .from(semesterFeeItems)
    .where(eq(semesterFeeItems.batchId, req.params.batchId))
    .orderBy(semesterFeeItems.semesterNumber);
  res.json(rows);
});

// Replaces the entire semester fee matrix for a batch in one shot — used both
// for manual grid edits (Save) and for committing a parsed Excel import,
// since both produce the same shape: the full set of rows to persist.
router.put("/:batchId/fee-items", requireEdit("batch"), async (req, res) => {
  const parsed = feeMatrixCommitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });

  const [batch] = await db.select().from(batches).where(eq(batches.id, req.params.batchId)).limit(1);
  if (!batch) return res.status(404).json({ message: "Batch not found" });

  await db.transaction(async (tx) => {
    await tx.delete(semesterFeeItems).where(eq(semesterFeeItems.batchId, batch.id));
    if (parsed.data.items.length > 0) {
      await tx.insert(semesterFeeItems).values(
        parsed.data.items.map((item) => ({
          batchId: batch.id,
          feeComponent: item.feeComponent,
          semesterNumber: item.semesterNumber,
          amount: String(item.amount),
        }))
      );
    }
  });

  await logActivity({
    universityId: batch.universityId,
    action: `Tuition fee breakdown updated (${parsed.data.items.length} rows)`,
    userId: req.user!.id,
  });

  const rows = await db
    .select()
    .from(semesterFeeItems)
    .where(eq(semesterFeeItems.batchId, batch.id))
    .orderBy(semesterFeeItems.semesterNumber);
  res.json(rows);
});

router.get("/fee-matrix/template", requireEdit("batch"), async (_req, res) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Fees");
  sheet.addRow(["University Name", "Fee Components", "Semester 1", "Semester 2", "Semester 3", "Semester 4", "Semester 5", "Semester 6", "Semester 7", "Semester 8", "Total Fee"]);
  sheet.getRow(1).font = { bold: true };
  sheet.addRow([null, "Tuition + Upskilling Fee", 145000, 125000, 125000, 125000, 125000, 125000, 125000, 125000, 1020000]);
  sheet.addRow([null, "Registration Fees", 5000, 0, 0, 0, 0, 0, 0, 0, 5000]);
  sheet.addRow([null, "Lab & Library Fees", 2500, 0, 2500, 0, 2500, 0, 2500, 0, 10000]);
  sheet.addRow([null, "Caution Deposit", 10000, 0, 0, 0, 0, 0, 0, 0, 10000]);
  sheet.addRow([null, "Other (Exam, Insurance, Maintenance, Annual Day)", 3750, 0, 3750, 0, 3750, 0, 3750, 0, 15000]);
  sheet.addRow([null, "Total Fee Payable", 166250, 125000, 131250, 125000, 131250, 125000, 131250, 125000, 1060000]);
  sheet.mergeCells("A1:A7");
  sheet.getCell("A1").value = "Example University Name";
  sheet.columns.forEach((col) => {
    col.width = 22;
  });

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="fee-breakdown-template.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

// Parses an uploaded fee-matrix sheet (component rows x semester columns) and
// returns the detected structure for the user to confirm — nothing is
// written to the database here, matching the confirm-before-write pattern
// used by the main Excel import.
router.post("/fee-matrix/preview", requireEdit("batch"), importUpload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "A .xlsx file is required" });
  try {
    const result = await parseFeeMatrix(req.file.path);
    if (result.rows.length === 0) {
      return res.status(400).json({
        message: "Couldn't find a fee table in this file — expected a header row with a 'Fee Components' column and 'Semester 1', 'Semester 2', ... columns.",
      });
    }
    res.json(result);
  } finally {
    fs.unlink(req.file.path, () => {});
  }
});

export default router;
