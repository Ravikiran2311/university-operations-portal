import { Router } from "express";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "../db/index.js";
import { universities, contacts, batches, semesterFeeItems, activityLog, users } from "../db/schema.js";
import { universityInputSchema, contactsInputSchema } from "../../../shared/validation.js";
import { requireAuth, requireEdit, requireRole } from "../middleware/auth.js";
import { logActivity } from "../lib/activity.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { search, state, status, programManagerId, batchYear } = req.query as Record<string, string | undefined>;

  const conditions = [];
  if (search) {
    conditions.push(
      or(ilike(universities.name, `%${search}%`), ilike(universities.code, `%${search}%`))
    );
  }
  if (state) conditions.push(eq(universities.state, state));
  if (status) conditions.push(eq(universities.status, status as (typeof universities.status.enumValues)[number]));
  if (programManagerId) conditions.push(eq(universities.programManagerId, programManagerId));

  let universityIdsWithBatchYear: string[] | null = null;
  if (batchYear) {
    const rows = await db
      .select({ universityId: batches.universityId })
      .from(batches)
      .where(eq(batches.year, Number(batchYear)));
    universityIdsWithBatchYear = rows.map((r) => r.universityId);
  }

  const rows = await db
    .select({
      id: universities.id,
      name: universities.name,
      code: universities.code,
      state: universities.state,
      status: universities.status,
      logoUrl: universities.logoUrl,
      programManagerId: universities.programManagerId,
      programManagerName: users.name,
      updatedAt: universities.updatedAt,
    })
    .from(universities)
    .leftJoin(users, eq(universities.programManagerId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(universities.updatedAt));

  const filtered = universityIdsWithBatchYear
    ? rows.filter((r) => universityIdsWithBatchYear!.includes(r.id))
    : rows;

  res.json(filtered);
});

router.get("/:id", async (req, res) => {
  const [university] = await db.select().from(universities).where(eq(universities.id, req.params.id)).limit(1);
  if (!university) return res.status(404).json({ message: "University not found" });

  const [contact] = await db.select().from(contacts).where(eq(contacts.universityId, university.id)).limit(1);

  const allBatches = await db
    .select()
    .from(batches)
    .where(eq(batches.universityId, university.id))
    .orderBy(desc(batches.year));

  const requestedYear = req.query.batchYear ? Number(req.query.batchYear) : undefined;
  const selectedBatch =
    allBatches.find((b) => b.year === requestedYear) ??
    allBatches.find((b) => b.isActive) ??
    allBatches[0] ??
    null;

  const feeItems = selectedBatch
    ? await db
        .select()
        .from(semesterFeeItems)
        .where(eq(semesterFeeItems.batchId, selectedBatch.id))
        .orderBy(semesterFeeItems.semesterNumber)
    : [];

  res.json({
    ...university,
    contacts: contact ?? null,
    batchYears: allBatches.map((b) => b.year),
    selectedBatch,
    semesterFeeItems: feeItems,
  });
});

router.get("/:id/activity", async (req, res) => {
  const rows = await db
    .select({
      id: activityLog.id,
      action: activityLog.action,
      field: activityLog.field,
      oldValue: activityLog.oldValue,
      newValue: activityLog.newValue,
      createdAt: activityLog.createdAt,
      userName: users.name,
    })
    .from(activityLog)
    .leftJoin(users, eq(activityLog.userId, users.id))
    .where(eq(activityLog.universityId, req.params.id))
    .orderBy(desc(activityLog.createdAt));
  res.json(rows);
});

router.post("/", requireEdit("university"), async (req, res) => {
  const parsed = universityInputSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });

  const [existing] = await db.select().from(universities).where(eq(universities.code, parsed.data.code)).limit(1);
  if (existing) return res.status(409).json({ message: "A university with that code already exists" });

  const [row] = await db.insert(universities).values(parsed.data).returning();
  await db.insert(contacts).values({ universityId: row.id });
  await logActivity({ universityId: row.id, action: "University Created", userId: req.user!.id });

  res.status(201).json(row);
});

router.patch("/:id", requireEdit("university"), async (req, res) => {
  const parsed = universityInputSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });

  const [before] = await db.select().from(universities).where(eq(universities.id, req.params.id)).limit(1);
  if (!before) return res.status(404).json({ message: "University not found" });

  const [row] = await db
    .update(universities)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(universities.id, req.params.id))
    .returning();

  for (const [field, newValue] of Object.entries(parsed.data)) {
    const oldValue = (before as Record<string, unknown>)[field];
    if (oldValue !== newValue) {
      await logActivity({
        universityId: row.id,
        action: `${field} updated`,
        field,
        oldValue: oldValue == null ? null : String(oldValue),
        newValue: newValue == null ? null : String(newValue),
        userId: req.user!.id,
      });
    }
  }

  res.json(row);
});

router.delete("/:id", requireRole("super_admin"), async (req, res) => {
  const [row] = await db.delete(universities).where(eq(universities.id, req.params.id)).returning();
  if (!row) return res.status(404).json({ message: "University not found" });
  res.json({ ok: true });
});

router.put("/:id/contacts", requireEdit("contacts"), async (req, res) => {
  const parsed = contactsInputSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });

  const [university] = await db.select().from(universities).where(eq(universities.id, req.params.id)).limit(1);
  if (!university) return res.status(404).json({ message: "University not found" });

  const [existing] = await db.select().from(contacts).where(eq(contacts.universityId, university.id)).limit(1);

  const row = existing
    ? (await db.update(contacts).set(parsed.data).where(eq(contacts.id, existing.id)).returning())[0]
    : (await db.insert(contacts).values({ ...parsed.data, universityId: university.id }).returning())[0];

  await logActivity({ universityId: university.id, action: "Contacts updated", userId: req.user!.id });

  res.json(row);
});

export default router;
