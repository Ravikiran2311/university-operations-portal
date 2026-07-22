import { Router } from "express";
import { desc, eq, and } from "drizzle-orm";
import { db } from "../db/index.js";
import { documents } from "../db/schema.js";
import { requireAuth, requireEdit } from "../middleware/auth.js";
import { documentUpload } from "../lib/upload.js";
import { logActivity } from "../lib/activity.js";
import { uploadToStorage, deleteFromStorage, getSignedDownloadUrl } from "../lib/storage.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { universityId, category } = req.query as Record<string, string | undefined>;
  if (!universityId) return res.status(400).json({ message: "universityId is required" });
  const conditions = [eq(documents.universityId, universityId)];
  if (category) conditions.push(eq(documents.category, category));
  const rows = await db
    .select()
    .from(documents)
    .where(and(...conditions))
    .orderBy(desc(documents.uploadedAt));
  res.json(rows);
});

router.post("/", requireEdit("documents"), documentUpload.single("file"), async (req, res) => {
  const { universityId, batchId, name, category } = req.body as {
    universityId?: string;
    batchId?: string;
    name?: string;
    category?: string;
  };
  if (!universityId || !req.file) return res.status(400).json({ message: "universityId and file are required" });

  const docName = name?.trim() || req.file.originalname;

  const existingVersions = await db
    .select({ version: documents.version })
    .from(documents)
    .where(and(eq(documents.universityId, universityId), eq(documents.name, docName)));
  const nextVersion = existingVersions.length
    ? Math.max(...existingVersions.map((v) => v.version)) + 1
    : 1;

  const storageKey = await uploadToStorage({
    buffer: req.file.buffer,
    originalName: req.file.originalname,
    contentType: req.file.mimetype,
    folder: `${universityId}/documents`,
  });

  const [row] = await db
    .insert(documents)
    .values({
      universityId,
      batchId: batchId || null,
      category: category || null,
      name: docName,
      filePath: storageKey,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      version: nextVersion,
      uploadedBy: req.user!.id,
    })
    .returning();

  await logActivity({
    universityId,
    action: `Document uploaded: ${docName} (v${nextVersion})`,
    userId: req.user!.id,
  });

  res.status(201).json(row);
});

router.get("/:id/download", async (req, res) => {
  const [row] = await db.select().from(documents).where(eq(documents.id, req.params.id)).limit(1);
  if (!row) return res.status(404).json({ message: "Document not found" });
  try {
    const url = await getSignedDownloadUrl(row.filePath, row.name);
    res.redirect(url);
  } catch {
    res.status(404).json({ message: "File missing in storage" });
  }
});

router.delete("/:id", requireEdit("documents"), async (req, res) => {
  const [row] = await db.delete(documents).where(eq(documents.id, req.params.id)).returning();
  if (!row) return res.status(404).json({ message: "Document not found" });
  await deleteFromStorage(row.filePath);
  res.json({ ok: true });
});

export default router;
