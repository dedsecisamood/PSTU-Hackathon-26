import "server-only";
import { getDb, schema } from "@/db";
import { site } from "./site";

/**
 * Every SMS e-Report sends. Rules:
 *  - never show a test name or a result
 *  - Bangla SMS holds only 70 characters per part, so keep Bangla short
 */
type Lang = "en" | "bn";

const host = () => site.url.replace(/^https?:\/\//, "");

export const smsTemplates = {
  login: (code: string, lang: Lang) =>
    lang === "bn"
      ? `e-Report কোড ${code}। ৫ মিনিট বৈধ। কাউকে বলবেন না।`
      : `Your e-Report code is ${code}. It expires in 5 minutes. Never share it with anyone.`,
  labLink: (code: string, lab: string, lang: Lang) =>
    lang === "bn"
      ? `${code} কোডটি ${lab.slice(0, 22)} কাউন্টারে বলুন। -e-Report`
      : `e-Report: Say this code at the ${lab.slice(0, 40)} counter to get your reports on your phone: ${code}`,
  reportReady: (lang: Lang) =>
    lang === "bn"
      ? `আপনার রিপোর্ট তৈরি। দেখুন: ${host()}/app`
      : `e-Report: Your report is ready. Open it at ${host()}/app`,
  reminderDue: (lang: Lang) =>
    lang === "bn"
      ? `আপনার পরবর্তী টেস্টের সময় হয়েছে। দেখুন: ${host()}/app`
      : `e-Report: A test you planned is due soon. Details in your app: ${host()}/app`,
  doctorCode: (code: string, lang: Lang) =>
    lang === "bn"
      ? `ডাক্তার রিপোর্ট দেখতে চান। কোড ${code}। শুধু ডাক্তারকে দিন।`
      : `e-Report: A doctor asked to see your records. Code ${code}. Share it only with the doctor in front of you.`,
};

export function smsSegments(text: string): number {
  const unicode = /[^\x00-\x7F]/.test(text);
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  return text.length <= single ? 1 : Math.ceil(text.length / multi);
}

interface SendResult {
  ok: boolean;
  ref?: string;
  error?: string;
}

async function sendViaSmsNetBd(to: string, msg: string): Promise<SendResult> {
  const apiKey = process.env.SMSNETBD_API_KEY;
  if (!apiKey) return { ok: false, error: "SMSNETBD_API_KEY missing" };
  // Alpha Net / sms.net.bd: POST https://api.sms.net.bd/sendsms (api_key, msg, to[, sender_id])
  const body = new URLSearchParams({ api_key: apiKey, msg, to });
  const sender = process.env.SMSNETBD_SENDER_ID;
  if (sender) body.set("sender_id", sender);
  try {
    const res = await fetch("https://api.sms.net.bd/sendsms", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json()) as { error: number | string; msg?: string; data?: { request_id?: number } };
    if (Number(json.error) === 0) return { ok: true, ref: String(json.data?.request_id ?? "") };
    return { ok: false, error: `${json.error}: ${json.msg ?? "unknown"}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network error" };
  }
}

export async function sendSms(phone: string, template: keyof typeof smsTemplates, msg: string): Promise<boolean> {
  const driver = process.env.SMS_DRIVER || "console";
  let result: SendResult;
  if (driver === "smsnetbd") {
    result = await sendViaSmsNetBd(phone, msg);
  } else {
    console.log(`\n📱 SMS to ${phone} [${template}]\n   ${msg}\n`);
    result = { ok: true, ref: "console" };
  }
  const db = await getDb();
  await db.insert(schema.smsLog).values({
    phone,
    template,
    segments: smsSegments(msg),
    status: result.ok ? "sent" : "failed",
    providerRef: result.ref,
    error: result.error,
  });
  if (!result.ok) console.error(`SMS failed to ${phone}: ${result.error}`);
  return result.ok;
}
