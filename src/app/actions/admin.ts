"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { hashPassword } from "@/lib/crypto";
import { requireAdmin } from "@/lib/session";
import { normalizePhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { requestFingerprint } from "@/lib/session";
import { getT } from "@/i18n/server";

export type AdminState = { error?: string; info?: string };

const instSchema = z.object({
  name: z.string().trim().min(2).max(120),
  kind: z.enum(["lab", "clinic", "hospital"]),
  city: z.string().trim().min(2).max(60),
  address: z.string().trim().max(200).optional(),
  managerName: z.string().trim().min(2).max(80),
  managerEmail: z.email().transform((e) => e.toLowerCase()),
  managerPassword: z.string().min(10).max(200),
});

export async function createInstitution(_prev: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const parsed = instSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Check every field. The password needs at least 10 characters." };
  const d = parsed.data;
  const db = await getDb();
  const [existing] = await db.select({ id: schema.staff.id }).from(schema.staff).where(eq(schema.staff.email, d.managerEmail)).limit(1);
  if (existing) return { error: "That manager email is already in use." };
  const [inst] = await db
    .insert(schema.institutions)
    .values({ name: d.name, kind: d.kind, city: d.city, address: d.address || null })
    .returning();
  await db.insert(schema.staff).values({
    institutionId: inst.id,
    name: d.managerName,
    email: d.managerEmail,
    passwordHash: hashPassword(d.managerPassword),
    role: "manager",
  });
  revalidatePath("/admin");
  return { info: `${inst.name} created. The manager can sign in at /lab/login.` };
}

export async function setInstitutionStatus(fd: FormData) {
  await requireAdmin();
  const status = String(fd.get("status"));
  if (!["pilot", "active", "paused"].includes(status)) return;
  const db = await getDb();
  await db
    .update(schema.institutions)
    .set({ status: status as "pilot" | "active" | "paused" })
    .where(eq(schema.institutions.id, String(fd.get("id"))));
  revalidatePath("/admin");
}

export async function setLeadStatus(fd: FormData) {
  await requireAdmin();
  const status = String(fd.get("status"));
  if (!["new", "contacted", "signed", "declined"].includes(status)) return;
  const db = await getDb();
  await db
    .update(schema.leads)
    .set({ status: status as "new" | "contacted" | "signed" | "declined" })
    .where(eq(schema.leads.id, String(fd.get("id"))));
  revalidatePath("/admin");
}

// ── Public: partner request form on /labs ─────────────────
const leadSchema = z.object({
  institutionName: z.string().trim().min(2).max(120),
  kind: z.enum(["lab", "clinic", "hospital"]),
  contactName: z.string().trim().min(2).max(80),
  phone: z.string(),
  city: z.string().trim().min(2).max(60),
  reportsPerDay: z.string().trim().max(20).optional(),
  message: z.string().trim().max(1000).optional(),
  website: z.string().max(0).optional(), // honeypot
});

export async function submitLead(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const { t } = await getT();
  const parsed = leadSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: t.common.required };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { error: t.login.errors.phone };
  const { ip } = await requestFingerprint();
  if (!(await rateLimit(`lead:${ip || "x"}`, 5, 3600))) return { error: t.login.errors.tooMany };
  const db = await getDb();
  const { website: _hp, ...data } = parsed.data;
  void _hp;
  await db.insert(schema.leads).values({ ...data, phone });
  return { info: t.labs.form.success };
}
