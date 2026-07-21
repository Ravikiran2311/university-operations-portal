import { Router } from "express";
import { desc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { notes, users } from "../db/schema.js";
import { noteInputSchema } from "../../../shared/validation.js";
import { requireAuth, requireEdit } from "../middleware/auth.js";
import { logActivity } from "../lib/activity.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { universityId } = req.query as Record<string, string | undefined>;
  if (!universityId) return res.status(400).json({ message: "universityId is required" });
  const rows = await db
    .select({
      id: notes.id,
      type: notes.type,
      content: notes.content,
      createdAt: notes.createdAt,
      batchId: notes.batchId,
      authorName: users.name,
    })
    .from(notes)
    .leftJoin(users, eq(notes.createdBy, users.id))
    .where(eq(notes.universityId, universityId))
    .orderBy(desc(notes.createdAt));
  res.json(rows);
});

router.post("/", requireEdit("notes"), async (req, res) => {
  const { universityId, ...body } = req.body as { universityId?: string } & Record<string, unknown>;
  if (!universityId) return res.status(400).json({ message: "universityId is required" });
  const parsed = noteInputSchema.safeParse(body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });

  const [row] = await db
    .insert(notes)
    .values({ ...parsed.data, universityId, createdBy: req.user!.id })
    .returning();

  await logActivity({
    universityId,
    action: `${parsed.data.type} note added`,
    userId: req.user!.id,
  });

  res.status(201).json(row);
});

router.delete("/:id", requireEdit("notes"), async (req, res) => {
  const [row] = await db.delete(notes).where(eq(notes.id, req.params.id)).returning();
  if (!row) return res.status(404).json({ message: "Note not found" });
  res.json({ ok: true });
});

export default router;
