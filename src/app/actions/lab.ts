"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { endStaffSession, requestFingerprint, requireLabStaff, startStaffSession } from "@/lib/session";
import { issueOtp, verifyOtp } from "@/lib/otp";
import { sendSms, smsTemplates } from "@/lib/sms";
import { logAccess } from "@/lib/audit";
import { createPatient, makeRoomIfAllowed, notifyReportReady } from "@/lib/records";
import { MAX_FILE_BYTES, saveFile, sniffMime } from "@/lib/storage";
import { namesMatch } from "@/lib/names";
import { normalizePhone } from "@/lib/phone";
import { readResultRows } from "@/lib/analytes";
import { addMonths, dhakaToday } from "@/lib/reminders";

export type FormState = { error?: string; info?: string; ok?: boolean };

// ── Sign in / out ─────────────────────────────────────────
export async function labSignIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const { t } = await getT();
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const { ip } = await requestFingerprint();
  if (!(await rateLimit(`staff:login:${ip || "x"}:${email}`, 8, 900))) return { error: t.lab.wrong };
  const db = await getDb();
  const [s] = await db.select().from(schema.staff).where(eq(schema.staff.email, email)).limit(1);
  // Always run scrypt so response time doesn't reveal whether the email exists.
  const valid = verifyPassword(password, s?.passwordHash ?? hashPassword("timing-equaliser"));
  if (!s || !valid || !s.active) return { error: t.lab.wrong };
  await startStaffSession(s.id);
  redirect(s.role === "admin" ? "/admin" : "/lab");
}

export async function labSignOut() {
  await endStaffSession();
  redirect("/lab/login");
}

// ── Linking a patient to this lab (code read out at the counter) ──
async function patientForLab(patientId: string) {
  const db = await getDb();
  const [p] = await db.select().from(schema.patients).where(eq(schema.patients.id, patientId)).limit(1);
  if (!p || p.deletedAt) redirect("/lab");
  return p;
}

export async function sendLinkCode(_prev: FormState, fd: FormData): Promise<FormState> {
  const { t } = await getT();
  const { institution } = await requireLabStaff();
  const p = await patientForLab(String(fd.get("patientId")));
  const issued = await issueOtp(p.phone, "lab_link", { patientId: p.id, institutionId: institution.id });
  if (!issued.ok) return { error: issued.reason === "cooldown" ? t.login.errors.cooldown : t.login.errors.tooMany };
  const ok = await sendSms(p.phone, "labLink", smsTemplates.labLink(issued.code, institution.name, p.language));
  if (!ok) return { error: t.login.errors.sms };
  return { info: t.lab.linkSent };
}

export async function confirmLink(_prev: FormState, fd: FormData): Promise<FormState> {
  const { t } = await getT();
  const { staff, institution } = await requireLabStaff();
  const p = await patientForLab(String(fd.get("patientId")));
  const res = await verifyOtp(p.phone, "lab_link", String(fd.get("code") || ""));
  if (!res.ok) return { error: t.login.errors[res.reason] };
  // The code was issued for one phone; make sure it was for this patient and this lab.
  if (res.meta?.institutionId !== institution.id || res.meta?.patientId !== p.id) return { error: t.login.errors.invalid };
  const db = await getDb();
  await db
    .insert(schema.institutionLinks)
    .values({ patientId: p.id, institutionId: institution.id, linkedByStaffId: staff.id })
    .onConflictDoNothing();
  await logAccess({ patientId: p.id, actor: "lab", actorLabel: institution.name, action: "link" });
  revalidatePath(`/lab/patient/${p.id}`);
  return { ok: true };
}

// ── Creating an e-Report ID at the counter (patient without a smartphone) ──
const newPatientSchema = z.object({
  phone: z.string(),
  fullName: z.string().trim().min(2).max(80),
  dateOfBirth: z.iso.date(),
  sex: z.enum(["female", "male", "other"]),
  language: z.enum(["en", "bn"]),
  consent: z.literal("on"),
});

export async function createPatientAtCounter(_prev: FormState, fd: FormData): Promise<FormState> {
  const { t } = await getT();
  const { staff, institution } = await requireLabStaff();
  const parsed = newPatientSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: t.common.required };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { error: t.login.errors.phone };
  let id: string;
  try {
    const p = await createPatient({
      phone,
      fullName: parsed.data.fullName.replace(/\s+/g, " "),
      dateOfBirth: parsed.data.dateOfBirth,
      sex: parsed.data.sex,
      language: parsed.data.language,
      createdByInstitutionId: institution.id,
    });
    id = p.id;
  } catch (e) {
    if (e instanceof Error && e.message === "PROFILE_LIMIT") return { error: t.login.limitReached };
    throw e;
  }
  // Created in person with consent, so the link is made at once.
  const db = await getDb();
  await db.insert(schema.institutionLinks).values({ patientId: id, institutionId: institution.id, linkedByStaffId: staff.id });
  await logAccess({ patientId: id, actor: "lab", actorLabel: institution.name, action: "card_issued" });
  redirect(`/lab/patient/${id}?created=1`);
}

// ── Uploading a report ───────────────────────────────────
const uploadSchema = z.object({
  patientId: z.uuid(),
  title: z.string().trim().min(1).max(120),
  nameOnReport: z.string().trim().min(2).max(80),
  reportDate: z.iso.date(),
});

export async function uploadLabReport(_prev: FormState, fd: FormData): Promise<FormState> {
  const { t } = await getT();
  const { staff, institution } = await requireLabStaff();
  const parsed = uploadSchema.safeParse(Object.fromEntries(fd));
  const file = fd.get("file");
  if (!parsed.success || !(file instanceof File) || file.size === 0) return { error: t.common.required };
  if (file.size > MAX_FILE_BYTES) return { error: t.lab.pdfOnly };

  const db = await getDb();
  const [link] = await db
    .select()
    .from(schema.institutionLinks)
    .where(and(eq(schema.institutionLinks.patientId, parsed.data.patientId), eq(schema.institutionLinks.institutionId, institution.id)))
    .limit(1);
  if (!link) return { error: t.lab.notLinked };
  const p = await patientForLab(parsed.data.patientId);

  // Safety stop: wrong name, no upload.
  if (!namesMatch(parsed.data.nameOnReport, p.fullName)) return { error: t.lab.nameMismatch };

  const results = readResultRows(fd);
  if (results.error) return { error: t.lab.resultsInvalid };
  const nextDue = String(fd.get("nextDue") || "");

  const buf = Buffer.from(await file.arrayBuffer());
  if (sniffMime(buf) !== "application/pdf") return { error: t.lab.pdfOnly };

  await makeRoomIfAllowed(p);
  const stored = await saveFile(buf);
  const [doc] = await db
    .insert(schema.documents)
    .values({
      patientId: p.id,
      institutionId: institution.id,
      uploadedByStaffId: staff.id,
      source: "lab",
      kind: "lab_report",
      title: parsed.data.title,
      reportDate: parsed.data.reportDate,
      nameOnReport: parsed.data.nameOnReport,
      storageKey: stored.key,
      sha256: stored.sha256,
      mimeType: "application/pdf",
      sizeBytes: buf.length,
    })
    .returning();
  if (results.rows.length > 0) {
    await db.insert(schema.results).values(
      results.rows.map((r) => ({ ...r, documentId: doc.id, patientId: p.id, takenOn: doc.reportDate, enteredBy: "lab" as const })),
    );
  }
  if (nextDue === "1" || nextDue === "3" || nextDue === "6") {
    await db.insert(schema.reminders).values({
      patientId: p.id,
      title: parsed.data.title,
      dueOn: addMonths(dhakaToday(), Number(nextDue)),
      createdBy: "lab",
      institutionId: institution.id,
    });
  }
  await logAccess({ patientId: p.id, actor: "lab", actorLabel: institution.name, action: "upload", documentId: doc.id });
  const smsOk = await notifyReportReady(p, doc.id);
  revalidatePath("/lab");
  return smsOk ? { ok: true, info: t.lab.sent } : { ok: true, error: t.lab.smsFailed };
}

// ── Staff management (lab managers) ───────────────────────
const staffSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().transform((e) => e.toLowerCase()),
  password: z.string().min(10).max(200),
  role: z.enum(["manager", "staff"]),
});

export async function addStaff(_prev: FormState, fd: FormData): Promise<FormState> {
  const { t } = await getT();
  const { staff, institution } = await requireLabStaff();
  if (staff.role !== "manager") return { error: t.common.error };
  const parsed = staffSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Name, a valid email and a password of at least 10 characters are required." };
  const db = await getDb();
  try {
    await db.insert(schema.staff).values({
      institutionId: institution.id,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
    });
  } catch {
    return { error: "That email is already in use." };
  }
  revalidatePath("/lab/staff");
  return { ok: true, info: "Added." };
}

export async function setStaffActive(fd: FormData) {
  const { staff, institution } = await requireLabStaff();
  if (staff.role !== "manager") return;
  const id = String(fd.get("id"));
  if (id === staff.id) return;
  const db = await getDb();
  await db
    .update(schema.staff)
    .set({ active: fd.get("active") === "1" })
    .where(and(eq(schema.staff.id, id), eq(schema.staff.institutionId, institution.id)));
  revalidatePath("/lab/staff");
}
