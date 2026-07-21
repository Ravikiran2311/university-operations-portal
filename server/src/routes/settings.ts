import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { states, programs, universityTypes, users } from "../db/schema.js";
import { lookupInputSchema } from "../../../shared/validation.js";
import { requireAuth, requireEdit } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const LOOKUP_TABLES = { states, programs, "university-types": universityTypes } as const;
type LookupKey = keyof typeof LOOKUP_TABLES;

function isLookupKey(value: string): value is LookupKey {
  return value in LOOKUP_TABLES;
}

// Program managers are needed to populate the "Manager" filter/dropdown for
// every role, not just Super Admin (who own /api/users), so it's exposed here.
router.get("/program-managers", async (_req, res) => {
  const rows = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.role, "program_manager"))
    .orderBy(users.name);
  res.json(rows);
});

router.get("/:resource", async (req, res) => {
  const { resource } = req.params;
  if (!isLookupKey(resource)) return res.status(404).json({ message: "Not found" });
  const table = LOOKUP_TABLES[resource];
  const rows = await db.select().from(table).orderBy(table.name);
  res.json(rows);
});

router.post("/:resource", requireEdit("settings"), async (req, res) => {
  const { resource } = req.params;
  if (!isLookupKey(resource)) return res.status(404).json({ message: "Not found" });
  const parsed = lookupInputSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input" });

  const table = LOOKUP_TABLES[resource];
  const [row] = await db.insert(table).values({ name: parsed.data.name }).returning();
  res.status(201).json(row);
});

router.delete("/:resource/:id", requireEdit("settings"), async (req, res) => {
  const { resource, id } = req.params;
  if (!isLookupKey(resource)) return res.status(404).json({ message: "Not found" });
  const table = LOOKUP_TABLES[resource];
  await db.delete(table).where(eq(table.id, id));
  res.json({ ok: true });
});

export default router;
