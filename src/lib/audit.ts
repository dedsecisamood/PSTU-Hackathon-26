import "server-only";
import { getDb, schema } from "@/db";
import { requestFingerprint } from "./session";

type Entry = Omit<typeof schema.accessLogs.$inferInsert, "id" | "createdAt" | "ipHash" | "userAgent">;

/** Every view and every change to a patient's record is written here (plan §3.3). */
export async function logAccess(entry: Entry) {
  const { ipHash, userAgent } = await requestFingerprint();
  const db = await getDb();
  await db.insert(schema.accessLogs).values({ ...entry, ipHash, userAgent });
}
