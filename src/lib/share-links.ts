import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hmac } from "./crypto";

/** Resolves a share-link token to its live report, or null if expired, stopped or deleted. */
export async function resolveShareLink(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const db = await getDb();
  const [row] = await db
    .select({ link: schema.shareLinks, doc: schema.documents, patient: schema.patients, lab: schema.institutions.name })
    .from(schema.shareLinks)
    .innerJoin(schema.documents, eq(schema.shareLinks.documentId, schema.documents.id))
    .innerJoin(schema.patients, eq(schema.shareLinks.patientId, schema.patients.id))
    .leftJoin(schema.institutions, eq(schema.documents.institutionId, schema.institutions.id))
    .where(
      and(
        eq(schema.shareLinks.tokenHash, hmac(`link:${token}`)),
        isNull(schema.shareLinks.revokedAt),
        gt(schema.shareLinks.expiresAt, new Date()),
        isNull(schema.patients.deletedAt),
        eq(schema.documents.status, "active"),
      ),
    )
    .limit(1);
  return row ?? null;
}
