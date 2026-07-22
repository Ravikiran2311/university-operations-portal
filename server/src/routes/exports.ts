import { Router } from "express";
import ExcelJS from "exceljs";
import { desc, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import { universities, batches, contacts, semesterFeeItems } from "../db/schema.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { CANONICAL_FIELDS } from "../lib/excelImport.js";

const router = Router();
router.use(requireAuth);

// Batch-wise backup/export — every university's full data for a batch year
// (or all years) as a spreadsheet. Uses the same column labels as the Excel
// import template, so this file can also be re-imported later as a real
// restore path, not just a read-only report.
router.get("/universities", requireRole("super_admin", "operations_admin"), async (req, res) => {
  const { year } = req.query as Record<string, string | undefined>;
  const yearNum = year ? Number(year) : undefined;

  const allUniversities = await db.select().from(universities).orderBy(universities.name);

  const universityIds = allUniversities.map((u) => u.id);
  const allBatches = universityIds.length
    ? await db
        .select()
        .from(batches)
        .where(inArray(batches.universityId, universityIds))
        .orderBy(desc(batches.year))
    : [];
  const allContacts = universityIds.length
    ? await db.select().from(contacts).where(inArray(contacts.universityId, universityIds))
    : [];

  const contactsByUniversity = new Map(allContacts.map((c) => [c.universityId, c]));
  const batchesByUniversity = new Map<string, typeof allBatches>();
  for (const batch of allBatches) {
    const list = batchesByUniversity.get(batch.universityId) ?? [];
    list.push(batch);
    batchesByUniversity.set(batch.universityId, list);
  }

  // Resolve one batch per university: the requested year if given (skip
  // universities that don't have it), else the active/most recent batch.
  const rows: { university: (typeof allUniversities)[number]; batch: (typeof allBatches)[number] | null }[] = [];
  for (const university of allUniversities) {
    const universityBatches = batchesByUniversity.get(university.id) ?? [];
    const batch = yearNum
      ? universityBatches.find((b) => b.year === yearNum)
      : (universityBatches.find((b) => b.isActive) ?? universityBatches[0] ?? null);
    if (yearNum && !batch) continue; // this university has no batch for the requested year
    rows.push({ university, batch: batch ?? null });
  }

  const feeItemsByBatch = new Map<string, { feeComponent: string; semesterNumber: number; amount: string }[]>();
  const batchIdsInScope = rows.map((r) => r.batch?.id).filter((id): id is string => !!id);
  if (batchIdsInScope.length) {
    const items = await db
      .select()
      .from(semesterFeeItems)
      .where(inArray(semesterFeeItems.batchId, batchIdsInScope))
      .orderBy(semesterFeeItems.semesterNumber);
    for (const item of items) {
      const list = feeItemsByBatch.get(item.batchId) ?? [];
      list.push(item);
      feeItemsByBatch.set(item.batchId, list);
    }
  }

  const workbook = new ExcelJS.Workbook();

  const universitySheet = workbook.addWorksheet("Universities");
  const headers = CANONICAL_FIELDS.map((f) => f.label);
  universitySheet.addRow(headers);
  universitySheet.getRow(1).font = { bold: true };
  universitySheet.columns.forEach((col) => {
    col.width = 24;
  });
  for (const { university, batch } of rows) {
    universitySheet.addRow(
      CANONICAL_FIELDS.map((f) => {
        const source = f.target === "batch" ? batch : university;
        const value = source ? (source as unknown as Record<string, unknown>)[f.key] : null;
        return value === null || value === undefined ? "" : value instanceof Date ? value.toISOString() : String(value);
      })
    );
  }

  const feeSheet = workbook.addWorksheet("Tuition Fee Breakdown");
  feeSheet.addRow(["University Name", "University Code", "Batch Year", "Fee Component", "Semester", "Amount"]);
  feeSheet.getRow(1).font = { bold: true };
  feeSheet.columns.forEach((col) => {
    col.width = 22;
  });
  for (const { university, batch } of rows) {
    if (!batch) continue;
    for (const item of feeItemsByBatch.get(batch.id) ?? []) {
      feeSheet.addRow([university.name, university.code, batch.year, item.feeComponent, item.semesterNumber, Number(item.amount)]);
    }
  }

  const contactsSheet = workbook.addWorksheet("Contacts");
  contactsSheet.addRow([
    "University Name", "University Code",
    "SPOC Name", "SPOC Email", "SPOC Phone",
    "Ops Contact Name", "Ops Contact Email", "Ops Contact Phone",
    "Academic Contact Name", "Academic Contact Email", "Academic Contact Phone",
    "Finance Contact Name", "Finance Contact Email", "Finance Contact Phone",
  ]);
  contactsSheet.getRow(1).font = { bold: true };
  contactsSheet.columns.forEach((col) => {
    col.width = 22;
  });
  for (const { university } of rows) {
    const c = contactsByUniversity.get(university.id);
    contactsSheet.addRow([
      university.name, university.code,
      c?.spocName ?? "", c?.spocEmail ?? "", c?.spocPhone ?? "",
      c?.opsContactName ?? "", c?.opsContactEmail ?? "", c?.opsContactPhone ?? "",
      c?.academicContactName ?? "", c?.academicContactEmail ?? "", c?.academicContactPhone ?? "",
      c?.financeContactName ?? "", c?.financeContactEmail ?? "", c?.financeContactPhone ?? "",
    ]);
  }

  const filename = yearNum ? `universities-backup-${yearNum}-${yearNum + 4}.xlsx` : "universities-backup-all.xlsx";
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  await workbook.xlsx.write(res);
  res.end();
});

export default router;
