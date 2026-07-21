import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import type { Role } from "../../../shared/validation.js";
import { canEdit, type EditableSection } from "../lib/permissions.js";

export interface AuthedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
}

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

export async function attachUser(req: Request, _res: Response, next: NextFunction) {
  if (!req.session.userId) return next();
  const [row] = await db.select().from(users).where(eq(users.id, req.session.userId)).limit(1);
  if (row && row.isActive) {
    req.user = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      isActive: row.isActive,
    };
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ message: "Not authenticated" });
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };
}

export function requireEdit(section: EditableSection) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });
    if (!canEdit(req.user.role, section)) {
      return res.status(403).json({ message: "You don't have permission to edit this" });
    }
    next();
  };
}
