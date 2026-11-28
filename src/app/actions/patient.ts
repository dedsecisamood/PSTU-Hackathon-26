"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient, setActiveProfile, endPatientSession, profilesForPhone } from "@/lib/session";
import { logAccess } from "@/lib/audit";
import { hmac, randomDigits, randomToken } from "@/lib/crypto";
import { activeDocumentCount, makeRoomIfAllowed, softDeleteDocument } from "@/lib/records";
import { MAX_FILE_BYTES, saveFile, sniffMime } from "@/lib/storage";
import { normalizePhone } from "@/lib/phone";
import { site } from "@/lib/site";
import type { EmergencyField } from "@/db/schema";

async function ownDoc(id: string) {
  const { patient } = await requirePatient();
  const db = await getDb();
  const [doc] = await db
    .select()
    .from(schema.documents)
    .where(and(eq(schema.documents.id, id), eq(schema.documents.patientId, patient.id)))
    .limit(1);
  if (!doc || doc.status === "deleted") redirect("/app");
  return { patient, doc, db };
}

// ── Documents ─────────────────────────────────────────────
export type UploadState = { error?: string };

const uploadSchema = z.object({
  title: z.string().trim().min(1).max(120),
  kind: z.enum(["lab_report", "prescription", "vaccination", "other"]),
  reportDate: z.iso.date(),
});

export async function uploadOwnDocument(_prev: UploadState, fd: FormData): Promise<UploadState> {
  const { t } = await getT();
  const { patient } = await requirePatient();
  const parsed = uploadSchema.safeParse(Object.fromEntries(fd));
  const file = fd.get("file");
  if (!parsed.success || !(file instanceof File) || file.size === 0) return { error: t.common.required };
  if (file.size > MAX_FILE_BYTES) return { error: t.app.add.tooBig };

  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffMime(buf);
  if (!mime) return { error: t.app.add.badType };

  await makeRoomIfAllowed(patient);
  if ((await activeDocumentCount(patient.id)) >= site.freeDocumentLimit) return { error: t.app.add.full };

  const stored = await saveFile(buf);
  const db = await getDb();
  const [doc] = await db
    .insert(schema.documents)
    .values({
      patientId: patient.id,
      source: "patient",
      kind: parsed.data.kind,
      title: parsed.data.title,
      reportDate: parsed.data.reportDate,
      storageKey: stored.key,
      sha256: stored.sha256,
      mimeType: mime,
      sizeBytes: buf.length,
      firstOpenedAt: new Date(),
    })
    .returning({ id: schema.documents.id });
  revalidatePath("/app");
  redirect(`/app/reports/${doc.id}`);
}

export async function toggleKeepForever(fd: FormData) {
  const { doc, db } = await ownDoc(String(fd.get("id")));
  await db.update(schema.documents).set({ keepForever: !doc.keepForever }).where(eq(schema.documents.id, doc.id));
  revalidatePath(`/app/reports/${doc.id}`);
}

export async function deleteOwnDocument(fd: FormData) {
  const { doc } = await ownDoc(String(fd.get("id")));
  await softDeleteDocument(doc);
  revalidatePath("/app");
  redirect("/app");
}

export async function markNotMine(fd: FormData) {
  const { patient, doc, db } = await ownDoc(String(fd.get("id")));
  if (doc.source !== "lab") return;
  await db.update(schema.documents).set({ status: "disputed" }).where(eq(schema.documents.id, doc.id));
  await logAccess({ patientId: patient.id, actor: "patient", action: "marked_not_mine", documentId: doc.id });
  revalidatePath("/app");
  redirect("/app");
}

// ── Doctor share codes ────────────────────────────────────
export async function createShareCode() {
  const { patient } = await requirePatient();
  const db = await getDb();
  // One live code at a time keeps things simple for the patient.
  await db
    .update(schema.shareGrants)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.shareGrants.patientId, patient.id), isNull(schema.shareGrants.revokedAt), isNull(schema.shareGrants.usedAt)));
  let code = "";
  for (let i = 0; i < 5; i++) {
    code = randomDigits(6);
    const clash = await db
      .select({ id: schema.shareGrants.id })
      .from(schema.shareGrants)
      .where(and(eq(schema.shareGrants.codeHash, hmac(`share:${code}`)), gt(schema.shareGrants.expiresAt, new Date()), isNull(schema.shareGrants.revokedAt)))
      .limit(1);
    if (clash.length === 0) break;
  }
  await db.insert(schema.shareGrants).values({
    patientId: patient.id,
    codeHash: hmac(`share:${code}`),
    via: "app",
    expiresAt: new Date(Date.now() + site.shareCodeMinutes * 60_000),
  });
  await logAccess({ patientId: patient.id, actor: "patient", action: "share_created" });
  // The code is shown once; we keep only its hash.
  const { cookies } = await import("next/headers");
  (await cookies()).set("er_share", code, { httpOnly: true, sameSite: "lax", path: "/app/share", maxAge: site.shareCodeMinutes * 60 });
  revalidatePath("/app/share");
}

export async function revokeShareCodes() {
  const { patient } = await requirePatient();
  const db = await getDb();
  await db
    .update(schema.shareGrants)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.shareGrants.patientId, patient.id), isNull(schema.shareGrants.revokedAt)));
  await logAccess({ patientId: patient.id, actor: "patient", action: "share_revoked" });
  const { cookies } = await import("next/headers");
  (await cookies()).delete({ name: "er_share", path: "/app/share" });
  revalidatePath("/app/share");
}

// ── QR card ───────────────────────────────────────────────
export async function blockCard() {
  const { patient } = await requirePatient();
  const db = await getDb();
  await db
    .update(schema.qrCards)
    .set({ status: "blocked", blockedAt: new Date() })
    .where(and(eq(schema.qrCards.patientId, patient.id), eq(schema.qrCards.status, "active")));
  await db.insert(schema.qrCards).values({ patientId: patient.id, token: randomToken(16) });
  await logAccess({ patientId: patient.id, actor: "patient", action: "card_blocked" });
  revalidatePath("/app/card");
  redirect("/app/card?blocked=1");
}

// ── Emergency profile ─────────────────────────────────────
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export type SaveState = { saved?: boolean; error?: string };

export async function saveEmergency(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const { patient } = await requirePatient();
  const { t } = await getT();
  const s = (k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
  const blood = s("bloodGroup", 3);
  const contactPhoneRaw = s("contactPhone", 20);
  const contactPhone = contactPhoneRaw ? normalizePhone(contactPhoneRaw) : null;
  if (contactPhoneRaw && !contactPhone) return { error: t.login.errors.phone };
  const fields: EmergencyField[] = ["bloodGroup", "allergies", "medications", "conditions", "contact"];
  const visible = Object.fromEntries(fields.map((f) => [f, fd.get(`show_${f}`) === "on"])) as Record<EmergencyField, boolean>;
  const db = await getDb();
  await db
    .insert(schema.emergencyProfiles)
    .values({ patientId: patient.id })
    .onConflictDoNothing();
  await db
    .update(schema.emergencyProfiles)
    .set({
      bloodGroup: blood && (BLOOD as readonly string[]).includes(blood) ? blood : null,
      allergies: s("allergies"),
      medications: s("medications"),
      conditions: s("conditions"),
      contactName: s("contactName", 80),
      contactPhone,
      visible,
      updatedAt: new Date(),
    })
    .where(eq(schema.emergencyProfiles.patientId, patient.id));
  revalidatePath("/app/emergency");
  revalidatePath("/app/card");
  return { saved: true };
}

// ── Settings ──────────────────────────────────────────────
export async function saveSettings(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const { patient } = await requirePatient();
  const db = await getDb();
  await db
    .update(schema.patients)
    .set({ autoCleanup: fd.get("autoCleanup") === "on" })
    .where(eq(schema.patients.id, patient.id));
  if (fd.get("autoCleanup") === "on") await makeRoomIfAllowed({ id: patient.id, autoCleanup: true });
  revalidatePath("/app", "layout");
  return { saved: true };
}

export async function switchProfile(fd: FormData) {
  const { phone } = await requirePatient();
  const id = String(fd.get("patientId"));
  const profiles = await profilesForPhone(phone);
  if (profiles.some((p) => p.id === id)) await setActiveProfile(id);
  redirect("/app");
}

export async function deleteProfile(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const { patient, phone } = await requirePatient();
  const { t } = await getT();
  if (String(fd.get("confirm")).trim().toUpperCase() !== "DELETE") return { error: t.app.settings.deleteConfirmLabel };
  const db = await getDb();
  const docs = await db.select().from(schema.documents).where(eq(schema.documents.patientId, patient.id));
  for (const d of docs) if (d.status !== "deleted") await softDeleteDocument(d);
  // Hard delete the person. Cascades remove cards, links, logs and grants.
  await db.delete(schema.patients).where(eq(schema.patients.id, patient.id));
  const rest = await profilesForPhone(phone);
  if (rest.length === 0) {
    await endPatientSession();
    redirect("/");
  }
  await setActiveProfile(rest[0].id);
  redirect("/app");
}
