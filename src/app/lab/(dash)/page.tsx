import Link from "next/link";
import { and, count, desc, eq, gte, isNotNull, isNull, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requireLabStaff } from "@/lib/session";
import { normalizePhone, maskPhone } from "@/lib/phone";
import { formatDateTime, num } from "@/lib/format";
import { Badge, ButtonLink, Icon } from "@/components/ui";

export default async function LabHome({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { t, lang } = await getT();
  const l = t.lab;
  const { institution } = await requireLabStaff();
  const db = await getDb();
  const q = ((await searchParams).q || "").trim();

  // Search by phone or e-Report ID.
  let results: { patient: typeof schema.patients.$inferSelect; linked: boolean }[] | null = null;
  let searchedPhone: string | null = null;
  if (q) {
    const phone = normalizePhone(q);
    const idPart = q.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^ER/, "");
    searchedPhone = phone;
    const rows = await db
      .select({ patient: schema.patients, linkedAt: schema.institutionLinks.linkedAt })
      .from(schema.patients)
      .leftJoin(
        schema.institutionLinks,
        and(eq(schema.institutionLinks.patientId, schema.patients.id), eq(schema.institutionLinks.institutionId, institution.id)),
      )
      .where(
        and(
          isNull(schema.patients.deletedAt),
          or(
            phone ? eq(schema.patients.phone, phone) : undefined,
            idPart.length === 6 ? eq(schema.patients.publicId, `ER-${idPart}`) : undefined,
          ) ?? eq(schema.patients.id, "00000000-0000-0000-0000-000000000000"),
        ),
      )
      .limit(5);
    results = rows.map((r) => ({ patient: r.patient, linked: Boolean(r.linkedAt) }));
  }

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const [[month], [opened], [linked]] = await Promise.all([
    db
      .select({ n: count() })
      .from(schema.documents)
      .where(and(eq(schema.documents.institutionId, institution.id), gte(schema.documents.createdAt, monthStart))),
    db
      .select({ n: count() })
      .from(schema.documents)
      .where(
        and(
          eq(schema.documents.institutionId, institution.id),
          gte(schema.documents.createdAt, monthStart),
          isNotNull(schema.documents.firstOpenedAt),
        ),
      ),
    db.select({ n: count() }).from(schema.institutionLinks).where(eq(schema.institutionLinks.institutionId, institution.id)),
  ]);
  const recent = await db
    .select({ doc: schema.documents, name: schema.patients.fullName, publicId: schema.patients.publicId })
    .from(schema.documents)
    .innerJoin(schema.patients, eq(schema.documents.patientId, schema.patients.id))
    .where(eq(schema.documents.institutionId, institution.id))
    .orderBy(desc(schema.documents.createdAt))
    .limit(15);
  const openRate = month.n ? Math.round((opened.n / month.n) * 100) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-6">
        <section className="card p-6">
          <h1 className="h-display text-[26px]">{l.searchTitle}</h1>
          <form className="mt-4 flex gap-2" action="/lab">
            <input
              name="q"
              defaultValue={q}
              placeholder={l.searchPlaceholder}
              autoFocus
              autoComplete="off"
              className="field-input flex-1 text-[19px]"
            />
            <button className="flex h-[50px] items-center gap-2 rounded-xl bg-brand px-5 text-[16px] font-medium text-white hover:bg-brand-600">
              <Icon name="search" className="size-5" /> <span className="hidden sm:inline">{l.search}</span>
            </button>
          </form>

          {results && (
            <div className="mt-5 space-y-2">
              {results.map(({ patient, linked }) => (
                <Link
                  key={patient.id}
                  href={`/lab/patient/${patient.id}`}
                  className="flex items-center gap-3.5 rounded-2xl bg-panel px-4 py-3.5 transition hover:bg-hair"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand text-[16px] font-semibold text-white">
                    {patient.fullName.trim()[0]?.toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-semibold">{patient.fullName}</span>
                    <span className="block text-[13.5px] text-muted">
                      <span className="font-mono">{patient.publicId}</span> · {maskPhone(patient.phone)} · {patient.dateOfBirth.slice(0, 4)}
                    </span>
                  </span>
                  {linked ? <Badge tone="ok">{l.linked}</Badge> : <Badge tone="muted">{l.notLinked}</Badge>}
                </Link>
              ))}
              {results.length === 0 && <p className="px-1 text-[15px] text-muted">{l.noResults}</p>}
              {(results.length < 3 || results.length === 0) && (
                <ButtonLink
                  href={`/lab/new${searchedPhone ? `?phone=0${searchedPhone.slice(3)}` : ""}`}
                  variant="secondary"
                  className="mt-2 w-full"
                >
                  <Icon name="plus" className="size-4" /> {l.createNew}
                </ButtonLink>
              )}
            </div>
          )}
        </section>

        <section className="grid grid-cols-3 gap-3">
          {[
            [l.stats.month, num(month.n, lang)],
            [l.stats.opened, `${num(openRate, lang)}%`],
            [l.stats.patients, num(linked.n, lang)],
          ].map(([k, v]) => (
            <div key={k} className="card p-4">
              <p className="text-[26px] font-semibold tracking-tight">{v}</p>
              <p className="text-[13px] leading-snug text-muted">{k}</p>
            </div>
          ))}
        </section>
      </div>

      <section>
        <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">{l.recent}</h2>
        {recent.length === 0 ? (
          <p className="card p-6 text-center text-[15px] text-muted">—</p>
        ) : (
          <ul className="card divide-y divide-hair overflow-hidden">
            {recent.map(({ doc, name, publicId }) => (
              <li key={doc.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{name}</span>
                  <span className="block truncate text-[13px] text-muted">
                    {doc.title} · <span className="font-mono">{publicId}</span> · {formatDateTime(doc.createdAt, lang)}
                  </span>
                </span>
                {doc.status === "disputed" ? (
                  <Badge tone="heart">{l.disputed}</Badge>
                ) : !doc.smsSentAt ? (
                  <Badge tone="warn">{l.smsFailed}</Badge>
                ) : doc.firstOpenedAt ? (
                  <Badge tone="ok">{l.opened}</Badge>
                ) : (
                  <Badge tone="muted">{l.notOpened}</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
