import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./db/index.js";
import { users, states, programs, universityTypes } from "./db/schema.js";

const STATE_NAMES = [
  "Andhra Pradesh",
  "Telangana",
  "Karnataka",
  "Tamil Nadu",
  "Maharashtra",
  "Uttar Pradesh",
  "Rajasthan",
  "Gujarat",
];

const PROGRAM_NAMES = ["B.Tech", "M.Tech", "MBA", "BCA", "MCA", "B.Pharm"];

const UNIVERSITY_TYPE_NAMES = ["Private", "Deemed", "State Public", "Central"];

/** The 4 role logins — safe to run anywhere, including production, since it's idempotent. */
export async function seedUsers() {
  const passwordHash = await bcrypt.hash("Admin@123", 10);
  const seedUsers = [
    { name: "Super Admin", email: "admin@university.com", role: "super_admin" as const },
    { name: "Operations Admin", email: "ops@university.com", role: "operations_admin" as const },
    { name: "Program Manager", email: "pm1@university.com", role: "program_manager" as const },
    { name: "Viewer", email: "viewer@university.com", role: "viewer" as const },
  ];

  const inserted = [];
  for (const u of seedUsers) {
    const [row] = await db
      .insert(users)
      .values({ ...u, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning();
    if (row) {
      inserted.push(row);
    } else {
      const [existing] = await db.select().from(users).where(eq(users.email, u.email)).limit(1);
      inserted.push(existing);
    }
  }
  return inserted;
}

/** Lookup values (states/programs/university types) — also safe anywhere. */
export async function seedLookups() {
  for (const name of STATE_NAMES) {
    await db.insert(states).values({ name }).onConflictDoNothing();
  }
  for (const name of PROGRAM_NAMES) {
    await db.insert(programs).values({ name }).onConflictDoNothing();
  }
  for (const name of UNIVERSITY_TYPE_NAMES) {
    await db.insert(universityTypes).values({ name }).onConflictDoNothing();
  }
}
