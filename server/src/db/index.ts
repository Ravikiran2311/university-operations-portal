import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

// On Vercel, every warm serverless instance keeps its own pool, and many can
// run concurrently — a handful of connections each (rather than the pg
// default of 10) keeps us well under a managed Postgres's connection limit.
// Point DATABASE_URL at Supabase's "Transaction" pooler (port 6543) in
// production so this works with many concurrent function instances.
// Managed providers like Supabase terminate TLS with a cert chain that Node's
// default CA bundle doesn't recognize as fully verifiable — connections are
// still encrypted, just not strictly chain-verified. Only relax this for
// non-local hosts so local Postgres (no SSL) is unaffected.
const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL);

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: process.env.VERCEL ? 3 : 10,
  ssl: isLocal ? undefined : { rejectUnauthorized: false },
});
export const db = drizzle(pool, { schema });
