"use server";

import { redirect } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { hmac, randomDigits } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { endDoctorSession, requestFingerprint, startDoctorSession } from "@/lib/session";
import { logAccess } from "@/lib/audit";
import { sendSms, smsTemplates } from "@/lib/sms";
import { site } from "@/lib/site";
import { toLatinDigits } from "@/lib/phone";

export type DoctorState = { error?: string; info?: string };

export async function openWithCode(_prev: DoctorState, fd: FormData): Promise<DoctorState> {
  const { t } = await getT();
  const { ip } = await requestFingerprint();
  if (!(await rateLimit(`doctor:open:${ip || "unknown"}`, 10, 900))) return { error: t.doctor.invalid };

  const code = toLatinDigits(String(fd.get("code") || "")).replace(/\D/g, "");
  const label = String(fd.get("viewerLabel") || "").trim().slice(0, 80) || null;
  if (code.length !== 6) return { error: t.doctor.invalid };

  const db = await getDb();
  const [grant] = await db
    .select()
    .from(schema.shareGrants)
    .where(
      and(
        eq(schema.shareGrants.codeHash, hmac(`share:${code}`)),
        isNull(schema.shareGrants.revokedAt),
        isNull(schema.shareGrants.usedAt),
        gt(schema.shareGrants.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!grant) return { error: t.doctor.invalid };

  const until = new Date(Date.now() + site.doctorSessionMinutes * 60_000);
  await db
    .update(schema.shareGrants)
    .set({ usedAt: new Date(), viewerLabel: label, expiresAt: until })
    .where(eq(schema.shareGrants.id, grant.id));
  await startDoctorSession(grant.id, until);
  await logAccess({ patientId: grant.patientId, actor: "doctor", actorLabel: label, action: "view_history" });
  redirect("/doctor/view");
}

/** For patients without a smartphone: the code goes to their phone by SMS. */
export async function sendCodeToPatient(_prev: DoctorState, fd: FormData): Promise<DoctorState> {
  const { t } = await getT();
  const { ip } = await requestFingerprint();
  if (!(await rateLimit(`doctor:sms:${ip || "unknown"}`, 5, 3600))) return { error: t.login.errors.tooMany };

  const publicId = String(fd.get("publicId") || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^ER/, "");
  if (publicId.length !== 6) return { error: t.doctor.notFound };

  const db = await getDb();
  const [patient] = await db
    .select()
    .from(schema.patients)
    .where(and(eq(schema.patients.publicId, `ER-${publicId}`), isNull(schema.patients.deletedAt)))
    .limit(1);
  if (!patient) return { error: t.doctor.notFound };
  if (!(await rateLimit(`doctor:sms:patient:${patient.id}`, 3, 3600))) return { error: t.login.errors.tooMany };

  const code = randomDigits(6);
  await db.insert(schema.shareGrants).values({
    patientId: patient.id,
    codeHash: hmac(`share:${code}`),
    via: "sms",
    expiresAt: new Date(Date.now() + 10 * 60_000),
  });
  const ok = await sendSms(patient.phone, "doctorCode", smsTemplates.doctorCode(code, patient.language));
  if (!ok) return { error: t.login.errors.sms };
  return { info: t.doctor.sent };
}

export async function endDoctorAccess() {
  await endDoctorSession();
  redirect("/doctor");
}
