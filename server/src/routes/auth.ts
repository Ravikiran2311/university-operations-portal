import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { loginSchema, forgotPasswordSchema, changePasswordSchema } from "../../../shared/validation.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input" });
  const { email, password, rememberMe } = parsed.data;

  const [row] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!row || !row.isActive) return res.status(401).json({ message: "Invalid email or password" });

  const valid = await bcrypt.compare(password, row.passwordHash);
  if (!valid) return res.status(401).json({ message: "Invalid email or password" });

  req.session.userId = row.id;
  if (rememberMe) {
    req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
  }

  res.json({ id: row.id, name: row.name, email: row.email, role: row.role });
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ ok: true });
  });
});

router.get("/me", requireAuth, (req, res) => {
  res.json(req.user);
});

router.post("/forgot-password", async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input" });
  // No email provider is configured yet; respond generically either way so we
  // don't leak which emails exist in the system.
  res.json({ message: "If that email exists, a password reset link has been sent." });
});

router.post("/change-password", requireAuth, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid input" });
  const { currentPassword, newPassword } = parsed.data;

  const [row] = await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1);
  if (!row) return res.status(404).json({ message: "User not found" });

  const valid = await bcrypt.compare(currentPassword, row.passwordHash);
  if (!valid) return res.status(400).json({ message: "Current password is incorrect" });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, row.id));

  res.json({ ok: true });
});

export default router;
