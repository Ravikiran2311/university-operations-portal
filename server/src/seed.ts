import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.js";
import {
  users,
  states,
  programs,
  universityTypes,
  universities,
  contacts,
  batches,
  semesterFeeItems,
  notes,
} from "./db/schema.js";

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

async function seedUsers() {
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

async function seedLookups() {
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

const SAMPLE_UNIVERSITIES = [
  { name: "Vignan University", code: "VIG001", state: "Andhra Pradesh", district: "Guntur", type: "Private" },
  { name: "KL University", code: "KLU002", state: "Andhra Pradesh", district: "Vaddeswaram", type: "Deemed" },
  { name: "Osmania University", code: "OSM003", state: "Telangana", district: "Hyderabad", type: "State Public" },
  { name: "VIT Vellore", code: "VIT004", state: "Tamil Nadu", district: "Vellore", type: "Deemed" },
  { name: "RV College of Engineering", code: "RVC005", state: "Karnataka", district: "Bengaluru", type: "Private" },
  { name: "MIT World Peace University", code: "MIT006", state: "Maharashtra", district: "Pune", type: "Private" },
];

async function seedUniversities(programManagerId: string) {
  for (const [i, u] of SAMPLE_UNIVERSITIES.entries()) {
    const [uni] = await db
      .insert(universities)
      .values({
        name: u.name,
        code: u.code,
        state: u.state,
        district: u.district,
        location: u.district,
        website: `https://www.${u.code.toLowerCase()}.edu.in`,
        campusAddress: `${u.district}, ${u.state}`,
        universityType: u.type,
        universityRelationsId: `UR-${1000 + i}`,
        programManagerId,
        status: "active",
        infrastructureNotes: "Modern campus with labs, library, and hostel facilities.",
      })
      .onConflictDoNothing({ target: universities.code })
      .returning();
    if (!uni) continue;

    await db.insert(contacts).values({
      universityId: uni.id,
      spocName: "Ramesh Kumar",
      spocEmail: `spoc@${u.code.toLowerCase()}.edu.in`,
      spocPhone: "9876543210",
      opsContactName: "Priya Sharma",
      opsContactEmail: `ops@${u.code.toLowerCase()}.edu.in`,
      opsContactPhone: "9876543211",
      academicContactName: "Dr. Anil Verma",
      academicContactEmail: `academics@${u.code.toLowerCase()}.edu.in`,
      academicContactPhone: "9876543212",
      financeContactName: "Sunita Rao",
      financeContactEmail: `finance@${u.code.toLowerCase()}.edu.in`,
      financeContactPhone: "9876543213",
    });

    for (const year of [2025, 2026]) {
      const [batch] = await db
        .insert(batches)
        .values({
          universityId: uni.id,
          year,
          isActive: year === 2026,
          eligibility: "10+2 with PCM, minimum 60% aggregate",
          courses: "B.Tech CSE, B.Tech ECE, MBA",
          specializations: "AI & ML, Data Science, Cybersecurity",
          intakeMin: 120,
          intakeMax: 180,
          applicationProcess: "Online application followed by entrance test and counseling",
          admissionStatus: year === 2026 ? "Open" : "Closed",
          registrationFee: "1500",
          hostelFee: "85000",
          transportationFee: "25000",
          otherFees: "5000",
          scholarshipInfo: "Merit-based scholarships up to 50% tuition waiver",
        })
        .returning();

      const feeMatrix: { feeComponent: string; amounts: number[] }[] = [
        { feeComponent: "Tuition + Upskilling Fee", amounts: [145000, 125000, 125000, 125000, 125000, 125000, 125000, 125000] },
        { feeComponent: "Registration Fees", amounts: [5000, 0, 0, 0, 0, 0, 0, 0] },
        { feeComponent: "Lab & Library Fees", amounts: [2500, 0, 2500, 0, 2500, 0, 2500, 0] },
        { feeComponent: "Caution Deposit", amounts: [10000, 0, 0, 0, 0, 0, 0, 0] },
        { feeComponent: "Other (Exam, Insurance, Maintenance, Annual Day)", amounts: [3750, 0, 3750, 0, 3750, 0, 3750, 0] },
      ];
      await db.insert(semesterFeeItems).values(
        feeMatrix.flatMap((row) =>
          row.amounts.map((amount, index) => ({
            batchId: batch.id,
            feeComponent: row.feeComponent,
            semesterNumber: index + 1,
            amount: String(amount),
          }))
        )
      );
    }

    await db.insert(notes).values({
      universityId: uni.id,
      type: "internal",
      content: "Initial onboarding complete. Awaiting signed MoU for the 2026 batch.",
      createdBy: programManagerId,
    });
  }
}

async function main() {
  console.log("Seeding users...");
  const seededUsers = await seedUsers();
  const programManager = seededUsers.find((u) => u?.role === "program_manager");

  console.log("Seeding lookups...");
  await seedLookups();

  console.log("Seeding universities...");
  await seedUniversities(programManager!.id);

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
