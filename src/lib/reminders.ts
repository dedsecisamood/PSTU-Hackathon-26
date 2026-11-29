import "server-only";
import { and, eq, isNull, lte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { sendSms, smsTemplates } from "./sms";

/** Today's date in Bangladesh, as YYYY-MM-DD. */
export function dhakaToday(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(d);
}

function dhakaHour(): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
}

/** Adds whole months to a YYYY-MM-DD date. */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

/**
 * Sends reminders that are due tomorrow or earlier. Runs only between
 * 9 am and 8 pm Bangladesh time, so nobody gets an SMS at night.
 * Each reminder is claimed atomically, so two servers never send it twice.
 */
export async function sendDueReminders(): Promise<number> {
  const hour = dhakaHour();
  if (hour < 9 || hour >= 20) return 0;
  const db = await getDb();
  const due = await db
    .select({ id: schema.reminders.id })
    .from(schema.reminders)
    .innerJoin(schema.patients, eq(schema.reminders.patientId, schema.patients.id))
    .where(
      and(
        eq(schema.reminders.status, "scheduled"),
        lte(schema.reminders.dueOn, dhakaToday(1)),
        isNull(schema.patients.deletedAt),
      ),
    )
    .limit(200);

  let sent = 0;
  for (const { id } of due) {
    const [claimed] = await db
      .update(schema.reminders)
      .set({ status: "sent", sentAt: sql`now()` })
      .where(and(eq(schema.reminders.id, id), eq(schema.reminders.status, "scheduled")))
      .returning({ patientId: schema.reminders.patientId });
    if (!claimed) continue;
    const [p] = await db
      .select({ phone: schema.patients.phone, language: schema.patients.language })
      .from(schema.patients)
      .where(eq(schema.patients.id, claimed.patientId))
      .limit(1);
    const ok = p ? await sendSms(p.phone, "reminderDue", smsTemplates.reminderDue(p.language)) : false;
    if (ok) sent++;
    else await db.update(schema.reminders).set({ status: "failed" }).where(eq(schema.reminders.id, id));
  }
  return sent;
}

const globalForJob = globalThis as unknown as { __reminderJob?: NodeJS.Timeout };

/** Checks for due reminders every 15 minutes while the server runs. */
export function startReminderJob() {
  // On Vercel there is no long-running server; Vercel Cron calls /api/cron/reminders instead.
  if (process.env.VERCEL || process.env.REMINDERS_ENABLED === "false" || globalForJob.__reminderJob) return;
  const run = () => sendDueReminders().catch((e) => console.error("Reminder job failed:", e));
  setTimeout(run, 30_000).unref();
  globalForJob.__reminderJob = setInterval(run, 15 * 60_000);
  globalForJob.__reminderJob.unref();
}
