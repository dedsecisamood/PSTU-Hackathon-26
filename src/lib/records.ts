import "server-only";
import { and, asc, count, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { randomPublicId, randomToken } from "./crypto";
import { site } from "./site";
import { deleteFile } from "./storage";
import { sendSms, smsTemplates } from "./sms";

type NewPatient = {
  phone: string;
  fullName: string;
  dateOfBirth: string;
  sex: "female" | "male" | "other";
  language: "en" | "bn";
  createdByInstitutionId?: string;
};

export async function countProfiles(phone: string) {
  const db = await getDb();
  const [r] = await db
    .select({ n: count() })
    .from(schema.patients)
    .where(and(eq(schema.patients.phone, phone), isNull(schema.patients.deletedAt)));
  return r?.n ?? 0;
}

/** Creates the patient, an empty emergency profile and their first QR card. */
export async function createPatient(input: NewPatient) {
  if ((await countProfiles(input.phone)) >= site.maxProfilesPerPhone) {
    throw new Error("PROFILE_LIMIT");
  }
  const db = await getDb();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const [p] = await db
        .insert(schema.patients)
        .values({ ...input, publicId: randomPublicId(), consentAt: new Date() })
        .returning();
      await db.insert(schema.emergencyProfiles).values({ patientId: p.id });
      await db.insert(schema.qrCards).values({ patientId: p.id, token: randomToken(16) });
      return p;
    } catch (e) {
      // Retry only on the (very rare) public ID collision.
      if (!(e instanceof Error) || !/patients_public_id/.test(String(e.message) + String((e as { cause?: unknown }).cause)))
        throw e;
    }
  }
  throw new Error("Could not allocate an e-Report ID");
}

export async function activeCard(patientId: string) {
  const db = await getDb();
  const [card] = await db
    .select()
    .from(schema.qrCards)
    .where(and(eq(schema.qrCards.patientId, patientId), eq(schema.qrCards.status, "active")))
    .limit(1);
  if (card) return card;
  const [created] = await db.insert(schema.qrCards).values({ patientId, token: randomToken(16) }).returning();
  return created;
}

export async function activeDocumentCount(patientId: string) {
  const db = await getDb();
  const [r] = await db
    .select({ n: count() })
    .from(schema.documents)
    .where(and(eq(schema.documents.patientId, patientId), eq(schema.documents.status, "active")));
  return r?.n ?? 0;
}

export async function softDeleteDocument(doc: { id: string; storageKey: string }) {
  const db = await getDb();
  await db
    .update(schema.documents)
    .set({ status: "deleted", deletedAt: new Date() })
    .where(eq(schema.documents.id, doc.id));
  await deleteFile(doc.storageKey);
}

/**
 * Free plan holds about 20 documents. If the patient turned on auto-cleanup,
 * the oldest documents not marked "keep forever" are removed to make room.
 * Lab reports are never refused: the lab is the paying customer and the
 * patient must always receive what the lab sends.
 */
export async function makeRoomIfAllowed(patient: { id: string; autoCleanup: boolean }) {
  if (!patient.autoCleanup) return;
  const db = await getDb();
  let n = await activeDocumentCount(patient.id);
  if (n < site.freeDocumentLimit) return;
  const candidates = await db
    .select()
    .from(schema.documents)
    .where(
      and(
        eq(schema.documents.patientId, patient.id),
        eq(schema.documents.status, "active"),
        eq(schema.documents.keepForever, false),
      ),
    )
    .orderBy(asc(schema.documents.reportDate), asc(schema.documents.createdAt));
  for (const doc of candidates) {
    if (n < site.freeDocumentLimit) break;
    await softDeleteDocument(doc);
    n--;
  }
}

export async function notifyReportReady(patient: { phone: string; language: "en" | "bn" }, documentId: string) {
  const ok = await sendSms(patient.phone, "reportReady", smsTemplates.reportReady(patient.language));
  if (ok) {
    const db = await getDb();
    await db.update(schema.documents).set({ smsSentAt: new Date() }).where(eq(schema.documents.id, documentId));
  }
  return ok;
}
