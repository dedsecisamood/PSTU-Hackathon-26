import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hashPassword } from "./crypto";
import { startReminderJob } from "./reminders";

export async function bootstrap() {
  if (process.env.NODE_ENV === "production") {
    for (const k of ["APP_SECRET", "FILE_ENCRYPTION_KEY", "APP_URL"]) {
      if (!process.env[k]) throw new Error(`${k} is not set`);
    }
    if ((process.env.SMS_DRIVER || "console") === "console") {
      console.warn("⚠ SMS_DRIVER=console: SMS messages are only printed to the log, not sent.");
    }
  }
  const db = await getDb();
  startReminderJob();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  if (password.length < 12) {
    console.warn("ADMIN_PASSWORD must be at least 12 characters. Admin not created.");
    return;
  }
  const [existing] = await db.select({ id: schema.staff.id }).from(schema.staff).where(eq(schema.staff.email, email)).limit(1);
  if (existing) return;
  await db.insert(schema.staff).values({ name: "Admin", email, passwordHash: hashPassword(password), role: "admin" });
  console.log(`Created admin account ${email}. Sign in at /lab/login, then remove ADMIN_PASSWORD from .env.`);
}
