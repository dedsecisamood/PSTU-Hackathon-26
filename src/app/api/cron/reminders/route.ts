import { NextResponse } from "next/server";
import { sendDueReminders } from "@/lib/reminders";
import { safeEqual } from "@/lib/crypto";

export const dynamic = "force-dynamic";

/**
 * Called once a day by Vercel Cron (vercel.json), at 10:00 Bangladesh time.
 * Vercel sends `Authorization: Bearer $CRON_SECRET`; anything else is refused.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") || "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const sent = await sendDueReminders();
  return NextResponse.json({ ok: true, sent });
}
