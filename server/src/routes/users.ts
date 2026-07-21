import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { createUserSchema, updateUserSchema } from "../../../shared/validation.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole("super_admin"));

const SAFE_COLUMNS = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  isActive: users.isActive,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

router.get("/", async (_req, res) => {
  const rows = await db.select(SAFE_COLUMNS).from(users).orderBy(users.name);
  res.json(rows);
});

router.post("/", async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input" });
  const { name, email, password, role } = parsed.data;

  const [existing] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (existing) return res.status(409).json({ message: "A user with that email already exists" });

  const passwordHash = await bcrypt.hash(password, 10);
  const [row] = await db
    .insert(users)
    .values({ name, email: email.toLowerCase(), passwordHash, role })
    .returning(SAFE_COLUMNS);
  res.status(201).json(row);
});

router.patch("/:id", async (req, res) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input" });

  const [row] = await db
    .update(users)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(users.id, req.params.id))
    .returning(SAFE_COLUMNS);
  if (!row) return res.status(404).json({ message: "User not found" });
  res.json(row);
});

router.delete("/:id", async (req, res) => {
  if (req.params.id === req.user!.id) {
    return res.status(400).json({ message: "You can't deactivate your own account" });
  }
  const [row] = await db
    .update(users)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(users.id, req.params.id))
    .returning(SAFE_COLUMNS);
  if (!row) return res.status(404).json({ message: "User not found" });
  res.json(row);
});

export default router;
