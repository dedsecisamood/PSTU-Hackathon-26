"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { logAccess } from "@/lib/audit";
import { hmac, randomToken } from "@/lib/crypto";
import { addMonths, dhakaToday } from "@/lib/reminders";
import { readResultRows } from "@/lib/analytes";
import { site } from "@/lib/site";

export type FeatureState = { error?: string; ok?: boolean; url?: string };

// ── Reminders ─────────────────────────────────────────────
export async function addReminder(_prev: FeatureState, fd: FormData): Promise<FeatureState> {
  const { t } = await getT();
  const { patient } = await requirePatient();
  const title = String(fd.get("title") || "").trim().slice(0, 80);
  const when = String(fd.get("when") || "");
  const today = dhakaToday();
  let dueOn = "";
  if (when === "1" || when === "3" || when === "6") dueOn = addMonths(today, Number(when));
  else if (when === "date") dueOn = String(fd.get("dueOn") || "");
  if (title.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(dueOn) || dueOn <= today || dueOn > addMonths(today, 36)) {
    return { error: t.app.reminders.invalid };
  }
  const db = await getDb();
  await db.insert(schema.reminders).values({ patientId: patient.id, title, dueOn, createdBy: "patient" });
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function removeReminder(fd: FormData) {
  const { patient } = await requirePatient();
  const db = await getDb();
  await db
    .update(schema.reminders)
    .set({ status: "cancelled" })
    .where(and(eq(schema.reminders.id, String(fd.get("id"))), eq(schema.reminders.patientId, patient.id)));
  revalidatePath("/app", "layout");
}

// ── Results a patient adds to their own uploads ───────────
export async function addOwnResult(_prev: FeatureState, fd: FormData): Promise<FeatureState> {
  const { t } = await getT();
  const { patient } = await requirePatient();
  const db = await getDb();
  const [doc] = await db
    .select()
    .from(schema.documents)
    .where(and(eq(schema.documents.id, String(fd.get("documentId"))), eq(schema.documents.patientId, patient.id)))
    .limit(1);
  // Lab results stay exactly as the lab entered them.
  if (!doc || doc.source !== "patient" || doc.status !== "active") return { error: t.common.error };
  const { rows, error } = readResultRows(fd);
  if (error || rows.length === 0) return { error: t.lab.resultsInvalid };
  await db.insert(schema.results).values(
    rows.map((r) => ({ ...r, documentId: doc.id, patientId: patient.id, takenOn: doc.reportDate, enteredBy: "patient" as const })),
  );
  revalidatePath(`/app/reports/${doc.id}`);
  revalidatePath("/app/trends");
  return { ok: true };
}

export async function removeOwnResult(fd: FormData) {
  const { patient } = await requirePatient();
  const db = await getDb();
  await db
    .delete(schema.results)
    .where(
      and(
        eq(schema.results.id, String(fd.get("id"))),
        eq(schema.results.patientId, patient.id),
        eq(schema.results.enteredBy, "patient"),
      ),
    );
  revalidatePath("/app/trends");
  revalidatePath(`/app/reports/${String(fd.get("documentId"))}`);
}

// ── Share one report by link ──────────────────────────────
export async function createShareLink(_prev: FeatureState, fd: FormData): Promise<FeatureState> {
  const { t } = await getT();
  const { patient } = await requirePatient();
  const db = await getDb();
  const [doc] = await db
    .select()
    .from(schema.documents)
    .where(and(eq(schema.documents.id, String(fd.get("documentId"))), eq(schema.documents.patientId, patient.id)))
    .limit(1);
  if (!doc || doc.status !== "active") return { error: t.common.error };
  const days = fd.get("days") === "7" ? 7 : 1;
  const live = await db
    .select({ id: schema.shareLinks.id })
    .from(schema.shareLinks)
    .where(
      and(
        eq(schema.shareLinks.patientId, patient.id),
        isNull(schema.shareLinks.revokedAt),
        gt(schema.shareLinks.expiresAt, new Date()),
      ),
    );
  if (live.length >= 20) return { error: t.login.errors.tooMany };
  const token = randomToken(24);
  await db.insert(schema.shareLinks).values({
    documentId: doc.id,
    patientId: patient.id,
    tokenHash: hmac(`link:${token}`),
    expiresAt: new Date(Date.now() + days * 86_400_000),
  });
  await logAccess({ patientId: patient.id, actor: "patient", action: "link_created", documentId: doc.id });
  revalidatePath(`/app/reports/${doc.id}`);
  // The full link is shown once. We store only its hash.
  return { ok: true, url: `${site.url}/s/${token}` };
}

export async function revokeShareLink(fd: FormData) {
  const { patient } = await requirePatient();
  const db = await getDb();
  const [link] = await db
    .update(schema.shareLinks)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.shareLinks.id, String(fd.get("id"))), eq(schema.shareLinks.patientId, patient.id)))
    .returning({ documentId: schema.shareLinks.documentId });
  if (link) {
    await logAccess({ patientId: patient.id, actor: "patient", action: "link_revoked", documentId: link.documentId });
    revalidatePath(`/app/reports/${link.documentId}`);
  }
}
