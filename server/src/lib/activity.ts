import { db } from "../db/index.js";
import { activityLog } from "../db/schema.js";

export async function logActivity(params: {
  universityId: string;
  action: string;
  field?: string;
  oldValue?: string | null;
  newValue?: string | null;
  userId?: string;
}) {
  await db.insert(activityLog).values({
    universityId: params.universityId,
    action: params.action,
    field: params.field ?? null,
    oldValue: params.oldValue ?? null,
    newValue: params.newValue ?? null,
    userId: params.userId ?? null,
  });
}
