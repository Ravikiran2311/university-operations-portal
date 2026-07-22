import "dotenv/config";
import { pool } from "./db/index.js";
import { seedUsers, seedLookups } from "./seedHelpers.js";

// Baseline only: the 4 role logins + lookup values. No sample/demo business
// data — this is what's safe to run against production. For local dev
// sample universities, run `npm run db:seed:demo` instead.
async function main() {
  console.log("Seeding users...");
  await seedUsers();

  console.log("Seeding lookups...");
  await seedLookups();

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
