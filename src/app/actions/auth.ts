"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getT, getLang } from "@/i18n/server";
import { normalizePhone } from "@/lib/phone";
import { issueOtp, verifyOtp } from "@/lib/otp";
import { sendSms, smsTemplates } from "@/lib/sms";
import { createPatient } from "@/lib/records";
import {
  endPatientSession,
  getPatientPhone,
  profilesForPhone,
  setActiveProfile,
  startPatientSession,
  requestFingerprint,
} from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { logAccess } from "@/lib/audit";

export type LoginState = { step: "phone" | "code"; phone?: string; error?: string; info?: string };

export async function requestLoginCode(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const { t } = await getT();
  const lang = await getLang();
  const phone = normalizePhone(String(fd.get("phone") || ""));
  if (!phone) return { step: "phone", error: t.login.errors.phone };

  const { ip } = await requestFingerprint();
  if (ip && !(await rateLimit(`otp:ip:${ip}`, 20, 3600))) return { step: "phone", error: t.login.errors.tooMany };

  const issued = await issueOtp(phone, "login");
  if (!issued.ok) {
    const error = issued.reason === "cooldown" ? t.login.errors.cooldown : t.login.errors.tooMany;
    // If they already have a code on the way, keep them on the code screen.
    return issued.reason === "cooldown" && fd.get("resend") ? { step: "code", phone, error } : { step: "phone", error };
  }
  const sent = await sendSms(phone, "login", smsTemplates.login(issued.code, lang));
  if (!sent) return { step: "phone", error: t.login.errors.sms };
  return { step: "code", phone };
}

export async function verifyLoginCode(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const { t } = await getT();
  const phone = normalizePhone(String(fd.get("phone") || ""));
  if (!phone) return { step: "phone", error: t.login.errors.phone };
  const res = await verifyOtp(phone, "login", String(fd.get("code") || ""));
  if (!res.ok) return { step: "code", phone, error: t.login.errors[res.reason] };
  await startPatientSession(phone);
  const profiles = await profilesForPhone(phone);
  if (profiles.length === 1) {
    await setActiveProfile(profiles[0].id);
    redirect("/app");
  }
  redirect("/login/profile");
}

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  dateOfBirth: z.iso.date(),
  sex: z.enum(["female", "male", "other"]),
  consent: z.literal("on"),
});

export type ProfileState = { error?: string; fields?: Record<string, string> };

export async function createProfile(_prev: ProfileState, fd: FormData): Promise<ProfileState> {
  const { t } = await getT();
  const lang = await getLang();
  const phone = await getPatientPhone();
  if (!phone) redirect("/login");
  const raw = Object.fromEntries(fd) as Record<string, string>;
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return { error: t.common.required, fields: raw };
  const dob = new Date(parsed.data.dateOfBirth);
  if (dob > new Date() || dob.getFullYear() < 1900) return { error: t.common.required, fields: raw };
  try {
    const p = await createPatient({
      phone,
      fullName: parsed.data.fullName.replace(/\s+/g, " "),
      dateOfBirth: parsed.data.dateOfBirth,
      sex: parsed.data.sex,
      language: lang,
    });
    await setActiveProfile(p.id);
    await logAccess({ patientId: p.id, actor: "patient", action: "card_issued" });
  } catch (e) {
    if (e instanceof Error && e.message === "PROFILE_LIMIT") return { error: t.login.limitReached, fields: raw };
    throw e;
  }
  redirect("/app");
}

export async function chooseProfile(fd: FormData) {
  const phone = await getPatientPhone();
  if (!phone) redirect("/login");
  const id = String(fd.get("patientId") || "");
  const profiles = await profilesForPhone(phone);
  if (!profiles.some((p) => p.id === id)) redirect("/login/profile");
  await setActiveProfile(id);
  redirect("/app");
}

export async function signOut() {
  await endPatientSession();
  redirect("/");
}
