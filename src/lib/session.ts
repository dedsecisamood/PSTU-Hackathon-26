import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hmac, randomToken } from "./crypto";

const COOKIE = {
  patient: "er_p",
  staff: "er_s",
  doctor: "er_d",
} as const;
const PROFILE_COOKIE = "er_profile";

const TTL = {
  patient: 60 * 60 * 24 * 30, // 30 days: patients should not have to log in at every lab visit
  staff: 60 * 60 * 12, // one working day
  doctor: 60 * 60, // overridden by grant expiry
};

type Kind = keyof typeof COOKIE;

const secure = () => process.env.NODE_ENV === "production";

async function createSession(
  kind: Kind,
  data: { phone?: string; staffId?: string; grantId?: string },
  ttlSeconds = TTL[kind],
) {
  const token = randomToken();
  const db = await getDb();
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
  await db.insert(schema.sessions).values({ tokenHash: hmac(token), kind, expiresAt, ...data });
  const jar = await cookies();
  jar.set(COOKIE[kind], token, {
    httpOnly: true,
    secure: secure(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

async function readSession(kind: Kind) {
  const jar = await cookies();
  const token = jar.get(COOKIE[kind])?.value;
  if (!token) return null;
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.sessions)
    .where(
      and(
        eq(schema.sessions.tokenHash, hmac(token)),
        eq(schema.sessions.kind, kind),
        gt(schema.sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return row ?? null;
}

async function destroySession(kind: Kind) {
  const jar = await cookies();
  const token = jar.get(COOKIE[kind])?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, hmac(token)));
  }
  jar.delete(COOKIE[kind]);
  if (kind === "patient") jar.delete(PROFILE_COOKIE);
}

// ── Patients ──────────────────────────────────────────────
export const startPatientSession = (phone: string) => createSession("patient", { phone });
export const endPatientSession = () => destroySession("patient");

export async function setActiveProfile(patientId: string) {
  const jar = await cookies();
  jar.set(PROFILE_COOKIE, patientId, {
    httpOnly: true,
    secure: secure(),
    sameSite: "lax",
    path: "/",
    maxAge: TTL.patient,
  });
}

export async function getPatientPhone(): Promise<string | null> {
  const s = await readSession("patient");
  return s?.phone ?? null;
}

export async function profilesForPhone(phone: string) {
  const db = await getDb();
  return db
    .select()
    .from(schema.patients)
    .where(and(eq(schema.patients.phone, phone), isNull(schema.patients.deletedAt)))
    .orderBy(asc(schema.patients.createdAt));
}

/** The signed-in patient profile, or a redirect to login / profile picker. */
export async function requirePatient() {
  const phone = await getPatientPhone();
  if (!phone) redirect("/login");
  const profiles = await profilesForPhone(phone);
  if (profiles.length === 0) redirect("/login/profile");
  const jar = await cookies();
  const wanted = jar.get(PROFILE_COOKIE)?.value;
  const patient = profiles.find((p) => p.id === wanted) ?? (profiles.length === 1 ? profiles[0] : null);
  if (!patient) redirect("/login/profile");
  return { phone, patient, profiles };
}

// ── Staff ─────────────────────────────────────────────────
export const startStaffSession = (staffId: string) => createSession("staff", { staffId });
export const endStaffSession = () => destroySession("staff");

export async function getStaff() {
  const s = await readSession("staff");
  if (!s?.staffId) return null;
  const db = await getDb();
  const [row] = await db
    .select({ staff: schema.staff, institution: schema.institutions })
    .from(schema.staff)
    .leftJoin(schema.institutions, eq(schema.staff.institutionId, schema.institutions.id))
    .where(and(eq(schema.staff.id, s.staffId), eq(schema.staff.active, true)))
    .limit(1);
  return row ?? null;
}

export async function requireLabStaff() {
  const row = await getStaff();
  if (!row || !row.institution) redirect("/lab/login");
  if (row.institution.status === "paused") redirect("/lab/login?paused=1");
  return { staff: row.staff, institution: row.institution };
}

export async function requireAdmin() {
  const row = await getStaff();
  if (!row || row.staff.role !== "admin") redirect("/lab/login");
  return row.staff;
}

// ── Doctors (no account in Phase 1: access comes from the patient's code) ──
export async function startDoctorSession(grantId: string, expiresAt: Date) {
  const seconds = Math.max(60, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  await createSession("doctor", { grantId }, seconds);
}
export const endDoctorSession = () => destroySession("doctor");

export async function getDoctorGrant() {
  const s = await readSession("doctor");
  if (!s?.grantId) return null;
  const db = await getDb();
  const [grant] = await db
    .select()
    .from(schema.shareGrants)
    .where(and(eq(schema.shareGrants.id, s.grantId), isNull(schema.shareGrants.revokedAt)))
    .limit(1);
  return grant ?? null;
}

// ── Request info for the access log ───────────────────────
export async function requestFingerprint() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || h.get("x-real-ip") || "").split(",")[0].trim();
  return {
    ipHash: ip ? hmac(`ip:${ip}`).slice(0, 32) : null,
    userAgent: (h.get("user-agent") || "").slice(0, 200) || null,
    ip,
  };
}
