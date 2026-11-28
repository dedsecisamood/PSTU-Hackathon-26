import "server-only";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hmac, randomDigits, safeEqual } from "./crypto";
import { rateLimit } from "./rate-limit";

type Purpose = "login" | "lab_link" | "doctor";

const TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export type IssueResult = { ok: true; code: string } | { ok: false; reason: "cooldown" | "too_many" };

/** Creates a fresh code. The caller sends it by SMS. */
export async function issueOtp(phone: string, purpose: Purpose, meta?: Record<string, string>): Promise<IssueResult> {
  if (!(await rateLimit(`otp:cool:${purpose}:${phone}`, 1, 45))) return { ok: false, reason: "cooldown" };
  if (!(await rateLimit(`otp:hour:${phone}`, 6, 3600))) return { ok: false, reason: "too_many" };
  const code = randomDigits(6);
  const db = await getDb();
  await db.insert(schema.otpCodes).values({
    phone,
    purpose,
    codeHash: hmac(`${purpose}:${phone}:${code}`),
    meta,
    expiresAt: new Date(Date.now() + TTL_MS),
  });
  return { ok: true, code };
}

export type VerifyResult =
  | { ok: true; meta: Record<string, string> | null }
  | { ok: false; reason: "invalid" | "expired" | "locked" };

/** Checks the latest unused code for this phone and purpose. */
export async function verifyOtp(phone: string, purpose: Purpose, code: string): Promise<VerifyResult> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.otpCodes)
    .where(
      and(
        eq(schema.otpCodes.phone, phone),
        eq(schema.otpCodes.purpose, purpose),
        isNull(schema.otpCodes.consumedAt),
        gt(schema.otpCodes.expiresAt, new Date(Date.now() - 60 * 60 * 1000)),
      ),
    )
    .orderBy(desc(schema.otpCodes.createdAt))
    .limit(1);
  if (!row) return { ok: false, reason: "expired" };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "locked" };
  if (row.expiresAt < new Date()) return { ok: false, reason: "expired" };

  const clean = code.replace(/\D/g, "");
  if (!safeEqual(row.codeHash, hmac(`${purpose}:${phone}:${clean}`))) {
    await db
      .update(schema.otpCodes)
      .set({ attempts: row.attempts + 1 })
      .where(eq(schema.otpCodes.id, row.id));
    return { ok: false, reason: row.attempts + 1 >= MAX_ATTEMPTS ? "locked" : "invalid" };
  }
  await db.update(schema.otpCodes).set({ consumedAt: new Date() }).where(eq(schema.otpCodes.id, row.id));
  return { ok: true, meta: row.meta ?? null };
}
