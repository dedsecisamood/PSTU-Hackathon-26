import Link from "next/link";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { site } from "@/lib/site";
import { formatDate, num } from "@/lib/format";
import { firstName } from "@/lib/names";
import { Badge, ButtonLink, Icon, Notice } from "@/components/ui";

export default async function ReportsHome() {
  const { t, lang } = await getT();
  const { patient } = await requirePatient();
  const db = await getDb();
  const docs = await db
    .select({ doc: schema.documents, lab: schema.institutions.name })
    .from(schema.documents)
    .leftJoin(schema.institutions, eq(schema.documents.institutionId, schema.institutions.id))
    .where(and(eq(schema.documents.patientId, patient.id), ne(schema.documents.status, "deleted")))
    .orderBy(desc(schema.documents.reportDate), desc(schema.documents.createdAt));

  const [nextReminder] = await db
    .select({ title: schema.reminders.title, dueOn: schema.reminders.dueOn })
    .from(schema.reminders)
    .where(and(eq(schema.reminders.patientId, patient.id), eq(schema.reminders.status, "scheduled")))
    .orderBy(asc(schema.reminders.dueOn))
    .limit(1);

  const visible = docs.filter((d) => d.doc.status === "active");
  const used = visible.length;
  const full = used >= site.freeDocumentLimit;

  return (
    <div className="space-y-6">
      <section>
        <p className="text-[15px] text-muted">{t.app.hello},</p>
        <h1 className="h-display text-[32px] leading-tight">{firstName(patient.fullName)}</h1>
        <p className="mt-1 text-[14px] text-muted">
          {t.app.yourId} <span className="font-mono font-medium tracking-wider text-ink-2">{patient.publicId}</span>
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ["/app/share", "share", t.app.shareCta, "bg-brand-50 text-brand"],
            ["/app/card", "card", t.app.cardCta, "bg-heart-50 text-heart"],
            ["/app/trends", "trend", t.app.trendsCta, "bg-brand-50 text-brand"],
            ["/app/reminders", "bell", t.app.remindersCta, "bg-brand-50 text-brand"],
          ] as const
        ).map(([href, icon, label, tone]) => (
          <Link key={href} href={href} className="card flex flex-col gap-3 p-4 transition hover:shadow-md">
            <span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}>
              <Icon name={icon} />
            </span>
            <span className="text-[16px] font-semibold">{label}</span>
          </Link>
        ))}
      </section>

      {nextReminder && (
        <Link href="/app/reminders" className="card flex items-center gap-3.5 px-4 py-3.5 transition hover:shadow-md">
          <Icon name="bell" className="size-5 text-brand" />
          <span className="flex-1 text-[15px]">
            <span className="text-muted">{t.app.nextDue}:</span> <span className="font-semibold">{nextReminder.title}</span>
            <span className="text-muted"> · {formatDate(nextReminder.dueOn, lang)}</span>
          </span>
          <Icon name="chevron" className="size-5 text-[#c7c7cc]" />
        </Link>
      )}

      {full && !patient.autoCleanup && <Notice tone="warn">{t.app.storageFull}</Notice>}

      {visible.length === 0 ? (
        <section className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand">
            <Icon name="doc" className="size-7" />
          </span>
          <h2 className="mt-5 text-[20px] font-semibold">{t.app.emptyTitle}</h2>
          <p className="mt-2 max-w-sm text-[15.5px] leading-relaxed text-ink-2">{t.app.emptyBody}</p>
          <ButtonLink href="/app/add" className="mt-6">
            <Icon name="plus" className="size-4" /> {t.app.addFirst}
          </ButtonLink>
        </section>
      ) : (
        <section>
          <ul className="card divide-y divide-hair overflow-hidden">
            {visible.map(({ doc, lab }) => (
              <li key={doc.id}>
                <Link href={`/app/reports/${doc.id}`} className="flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-panel/60">
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${doc.source === "lab" ? "bg-brand-50 text-brand" : "bg-panel text-ink-2"}`}
                  >
                    <Icon name={doc.mimeType === "application/pdf" ? "doc" : "camera"} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[16px] font-semibold">{doc.title}</span>
                      {!doc.firstOpenedAt && doc.source === "lab" && <Badge tone="heart">{t.app.newBadge}</Badge>}
                    </span>
                    <span className="block truncate text-[13.5px] text-muted">
                      {lab ? lab : t.app.yourUpload} · {formatDate(doc.reportDate, lang)}
                      {doc.keepForever && <> · ★</>}
                    </span>
                  </span>
                  <Icon name="chevron" className="size-5 shrink-0 text-[#c7c7cc]" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 px-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-hair">
              <div
                className={`h-full rounded-full ${full ? "bg-heart" : "bg-brand"}`}
                style={{ width: `${Math.min(100, (used / site.freeDocumentLimit) * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[12.5px] text-muted">
              {num(Math.min(used, 999), lang)} / {num(site.freeDocumentLimit, lang)} {t.app.storage}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
