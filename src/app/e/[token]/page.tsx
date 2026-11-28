import { notFound } from "next/navigation";
import Link from "next/link";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { getPatientPhone, requestFingerprint } from "@/lib/session";
import { logAccess } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { ageFrom } from "@/lib/names";
import { formatPhone } from "@/lib/phone";
import { num } from "@/lib/format";
import { LogoMark } from "@/components/Logo";
import { Icon } from "@/components/ui";
import { LangToggle } from "@/components/LangToggle";

export const metadata = { title: "Emergency information", robots: { index: false, follow: false } };

export default async function EmergencyCard({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) notFound();
  const { t, lang } = await getT();
  const e = t.emergency;

  const { ip } = await requestFingerprint();
  if (ip && !(await rateLimit(`scan:${ip}`, 60, 3600))) notFound();

  const db = await getDb();
  const [row] = await db
    .select({ card: schema.qrCards, patient: schema.patients, ep: schema.emergencyProfiles })
    .from(schema.qrCards)
    .innerJoin(schema.patients, eq(schema.qrCards.patientId, schema.patients.id))
    .leftJoin(schema.emergencyProfiles, eq(schema.emergencyProfiles.patientId, schema.patients.id))
    .where(and(eq(schema.qrCards.token, token), isNull(schema.patients.deletedAt)))
    .limit(1);
  if (!row) notFound();

  const shell = (body: React.ReactNode) => (
    <div className="min-h-dvh bg-panel">
      <header className="mx-auto flex h-14 max-w-[560px] items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <LogoMark size={26} /> e-Report
        </Link>
        <LangToggle />
      </header>
      <main className="mx-auto max-w-[560px] px-5 pb-16">{body}</main>
    </div>
  );

  if (row.card.status !== "active") {
    return shell(
      <div className="card mt-6 p-8 text-center">
        <Icon name="ban" className="mx-auto size-10 text-muted" />
        <h1 className="mt-4 text-[22px] font-semibold">{e.blocked}</h1>
        <p className="mt-2 text-ink-2">{e.blockedBody}</p>
      </div>,
    );
  }

  const { patient, ep } = row;
  const isOwner = (await searchParams).preview === "1" && (await getPatientPhone()) === patient.phone;
  if (!isOwner) await logAccess({ patientId: patient.id, actor: "emergency", action: "view_emergency" });

  const v = ep?.visible ?? { bloodGroup: false, allergies: false, medications: false, conditions: false, contact: false };
  const facts = [
    { show: v.allergies && ep?.allergies, label: t.app.emergency.allergies, value: ep?.allergies },
    { show: v.medications && ep?.medications, label: t.home.cardFields[2], value: ep?.medications },
    { show: v.conditions && ep?.conditions, label: t.app.emergency.conditions, value: ep?.conditions },
  ].filter((f) => f.show);
  const blood = v.bloodGroup && ep?.bloodGroup;
  const contact = v.contact && ep?.contactPhone;
  const empty = !blood && !contact && facts.length === 0;

  return shell(
    <div className="space-y-4 pt-2">
      <section className="overflow-hidden rounded-[var(--radius-card)] bg-heart text-white shadow-[var(--shadow-soft)]">
        <div className="p-6">
          <p className="text-[13px] font-semibold uppercase tracking-wider text-white/80">{e.title}</p>
          <h1 className="mt-1 text-[30px] font-semibold leading-tight">{patient.fullName}</h1>
          <p className="mt-1 text-[16px] text-white/85">
            {e.age}: {num(ageFrom(patient.dateOfBirth), lang)} · {t.login.sexes[patient.sex]}
          </p>
        </div>
        {blood && (
          <div className="flex items-center justify-between border-t border-white/20 bg-black/10 px-6 py-4">
            <span className="text-[15px] text-white/85">{t.app.emergency.bloodGroup}</span>
            <span className="text-[34px] font-bold leading-none">{ep!.bloodGroup}</span>
          </div>
        )}
      </section>

      {facts.length > 0 && (
        <section className="card divide-y divide-hair">
          {facts.map((f) => (
            <div key={f.label} className="p-5">
              <p className="text-[13px] font-semibold uppercase tracking-wider text-muted">{f.label}</p>
              <p className="mt-1 whitespace-pre-line text-[18px] leading-snug">{f.value}</p>
            </div>
          ))}
        </section>
      )}

      {contact && (
        <a href={`tel:+${ep!.contactPhone}`} className="card flex items-center gap-4 p-5 transition hover:bg-white/70">
          <span className="flex size-12 items-center justify-center rounded-full bg-ok text-white">
            <Icon name="phone" className="size-6" />
          </span>
          <span className="flex-1">
            <span className="block text-[13px] font-semibold uppercase tracking-wider text-muted">{t.app.emergency.contact}</span>
            <span className="block text-[18px] font-semibold">{ep!.contactName || formatPhone(ep!.contactPhone!)}</span>
            <span className="block text-[15px] text-ink-2">{formatPhone(ep!.contactPhone!)}</span>
          </span>
          <span className="rounded-full bg-ok px-4 py-2 text-[15px] font-semibold text-white">{e.call}</span>
        </a>
      )}

      {empty && <p className="card p-6 text-center text-ink-2">{e.nothing}</p>}

      <p className="px-1 text-[13.5px] leading-relaxed text-muted">
        {e.logged} {e.full}
      </p>
    </div>,
  );
}
