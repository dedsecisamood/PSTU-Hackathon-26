import { redirect } from "next/navigation";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { getDoctorGrant } from "@/lib/session";
import { ageFrom } from "@/lib/names";
import { formatDate, formatTime, num } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { LogoMark } from "@/components/Logo";
import { Badge, Icon } from "@/components/ui";
import { endDoctorAccess } from "@/app/actions/doctor";
import { loadSeries } from "@/lib/trends";
import { TrendCard } from "@/components/TrendCard";

export const metadata = { title: "Patient history", robots: { index: false } };

export default async function DoctorView() {
  const grant = await getDoctorGrant();
  if (!grant || !grant.usedAt || grant.expiresAt < new Date()) redirect("/doctor");
  const { t, lang } = await getT();
  const d = t.doctor;
  const db = await getDb();
  const [patient] = await db.select().from(schema.patients).where(eq(schema.patients.id, grant.patientId)).limit(1);
  if (!patient || patient.deletedAt) redirect("/doctor");
  const [ep] = await db.select().from(schema.emergencyProfiles).where(eq(schema.emergencyProfiles.patientId, patient.id)).limit(1);
  const docs = await db
    .select({ doc: schema.documents, lab: schema.institutions.name })
    .from(schema.documents)
    .leftJoin(schema.institutions, eq(schema.documents.institutionId, schema.institutions.id))
    .where(and(eq(schema.documents.patientId, patient.id), eq(schema.documents.status, "active")))
    .orderBy(desc(schema.documents.reportDate), desc(schema.documents.createdAt));
  const series = await loadSeries(patient.id);

  const facts = [
    [t.app.emergency.bloodGroup, ep?.bloodGroup],
    [t.app.emergency.allergies, ep?.allergies],
    [t.app.emergency.medications, ep?.medications],
    [t.app.emergency.conditions, ep?.conditions],
    [t.app.emergency.contact, ep?.contactPhone ? `${ep.contactName ?? ""} ${formatPhone(ep.contactPhone)}`.trim() : null],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className="min-h-dvh bg-panel pb-16">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-panel/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[860px] items-center gap-3 px-5">
          <LogoMark size={26} />
          <span className="font-semibold">{d.historyTitle}</span>
          <span className="ml-auto hidden items-center gap-1.5 text-[14px] text-muted sm:flex">
            <Icon name="clock" className="size-4" /> {d.accessUntil} {formatTime(grant.expiresAt, lang)}
          </span>
          <form action={endDoctorAccess}>
            <button className="rounded-full bg-white px-3.5 py-1.5 text-[14px] font-medium shadow-sm hover:bg-hair">{d.end}</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-[860px] space-y-5 px-5 pt-6">
        <section className="card p-6">
          <h1 className="h-display text-[28px]">{patient.fullName}</h1>
          <p className="mt-1 text-[15px] text-muted">
            {d.age} {num(ageFrom(patient.dateOfBirth), lang)} {d.years} · {t.login.sexes[patient.sex]} ·{" "}
            <span className="font-mono">{patient.publicId}</span>
          </p>
        </section>

        {facts.length > 0 && (
          <section className="card p-6">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-heart">{d.emergency}</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[13px] text-muted">{k}</dt>
                  <dd className="text-[16px] font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {series.length > 0 && (
          <section className="space-y-3">
            <h2 className="px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">{d.trends}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {series.map((s) => (
                <TrendCard key={s.key} s={s} t={t.app.trends} lang={lang} />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">{d.reports}</h2>
          {docs.length === 0 ? (
            <p className="card p-6 text-center text-muted">{d.none}</p>
          ) : (
            <ul className="card divide-y divide-hair overflow-hidden">
              {docs.map(({ doc, lab }) => (
                <li key={doc.id}>
                  <Link href={`/api/files/${doc.id}`} target="_blank" className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-panel/60">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand">
                      <Icon name="doc" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-semibold">{doc.title}</span>
                      <span className="block text-[13.5px] text-muted">
                        {lab ?? t.app.yourUpload} · {formatDate(doc.reportDate, lang)}
                      </span>
                    </span>
                    <Badge tone="muted">{t.app.kinds[doc.kind]}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="px-1 text-[13.5px] text-muted">{d.privacy}</p>
      </main>
    </div>
  );
}
