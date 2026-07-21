import { Router } from "express";
import { countDistinct, count, desc, lt, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { universities, batches, documents } from "../db/schema.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/stats", async (_req, res) => {
  const [[universityStats], [stateStats], [batchStats], [documentStats], [pendingStats]] = await Promise.all([
    db.select({ count: count() }).from(universities),
    db.select({ count: countDistinct(universities.state) }).from(universities),
    db.select({ count: count() }).from(batches),
    db.select({ count: count() }).from(documents),
    db
      .select({ count: count() })
      .from(universities)
      .where(lt(universities.updatedAt, sql`now() - interval '30 days'`)),
  ]);

  res.json({
    totalUniversities: universityStats.count,
    totalStates: stateStats.count,
    totalBatches: batchStats.count,
    documentsUploaded: documentStats.count,
    pendingUpdates: pendingStats.count,
  });
});

router.get("/recent-universities", async (_req, res) => {
  const rows = await db
    .select({
      id: universities.id,
      name: universities.name,
      state: universities.state,
      status: universities.status,
      updatedAt: universities.updatedAt,
    })
    .from(universities)
    .orderBy(desc(universities.updatedAt))
    .limit(6);
  res.json(rows);
});

export default router;
