import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { formatDate, formatDateTime, num } from "@/lib/format";
import { removeOwnResult, revokeShareLink } from "@/app/actions/features";
import { AddResultForm, ShareLinkForm } from "./forms";
import { Badge, Icon, Notice, buttonClass } from "@/components/ui";
import { SubmitButton } from "@/components/forms";
import { deleteOwnDocument, markNotMine, toggleKeepForever } from "@/app/actions/patient";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { t, lang } = await getT();
  const v = t.app.viewer;
  const { patient } = await requirePatient();
  const db = await getDb();
  const [row] = await db
    .select({ doc: schema.documents, lab: schema.institutions.name })
    .from(schema.documents)
    .leftJoin(schema.institutions, eq(schema.documents.institutionId, schema.institutions.id))
    .where(and(eq(schema.documents.id, id), eq(schema.documents.patientId, patient.id)))
    .limit(1);
  if (!row || row.doc.status === "deleted") notFound();
  const { doc, lab } = row;
  const src = `/api/files/${doc.id}`;
  const results = await db
    .select()
    .from(schema.results)
    .where(eq(schema.results.documentId, doc.id))
    .orderBy(asc(schema.results.createdAt));
  const links = await db
    .select()
    .from(schema.shareLinks)
    .where(and(eq(schema.shareLinks.documentId, doc.id), isNull(schema.shareLinks.revokedAt), gt(schema.shareLinks.expiresAt, new Date())))
    .orderBy(desc(schema.shareLinks.createdAt));

  return (
    <div className="space-y-5">
      <Link href="/app" className="-ml-1 inline-flex items-center gap-1 text-[15px] text-brand">
        <Icon name="back" className="size-5" /> {v.back}
      </Link>

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={doc.source === "lab" ? "brand" : "muted"}>{t.app.kinds[doc.kind]}</Badge>
          {doc.keepForever && <Badge tone="ok">★ {t.app.keep}</Badge>}
        </div>
        <h1 className="h-display mt-2 text-[28px] leading-tight">{doc.title}</h1>
        <p className="mt-1 text-[15px] text-muted">
          {lab ? `${t.app.fromLab} ${lab}` : t.app.yourUpload} · {v.reportDate}: {formatDate(doc.reportDate, lang)}
        </p>
      </header>

      {doc.status === "disputed" ? (
        <Notice tone="warn">{v.disputed}</Notice>
      ) : (
        <>
          <div className="card overflow-hidden">
            {doc.mimeType === "application/pdf" ? (
              <object data={src} type="application/pdf" className="block h-[70vh] w-full">
                <div className="p-6 text-center">
                  <a href={`${src}?download=1`} className={buttonClass("primary")}>
                    <Icon name="download" className="size-4" /> {v.download}
                  </a>
                </div>
              </object>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={doc.title} className="block w-full" />
            )}
          </div>

          <p className="px-1 text-[14px] text-muted">{v.noAdvice}</p>

          {(results.length > 0 || doc.source === "patient") && (
            <section className="card p-5">
              <h2 className="text-[17px] font-semibold">{v.resultsTitle}</h2>
              {results.length > 0 && (
                <ul className="mt-3 divide-y divide-hair">
                  {results.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 py-2.5">
                      <span className="flex-1 text-[15px]">{r.label}</span>
                      <span className="text-[15px] font-semibold tabular-nums">
                        {r.value} <span className="font-normal text-muted">{r.unit}</span>
                      </span>
                      {r.enteredBy === "patient" && (
                        <form action={removeOwnResult}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="documentId" value={doc.id} />
                          <button className="rounded-full p-1.5 text-muted hover:bg-heart-50 hover:text-heart" aria-label={v.delete}>
                            <Icon name="trash" className="size-4" />
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {doc.source === "patient" && (
                <>
                  <p className="mt-2 text-[14px] text-muted">{v.resultsSub}</p>
                  <AddResultForm documentId={doc.id} labels={t.lab} t={v} />
                </>
              )}
            </section>
          )}

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold">
              <Icon name="link" className="size-5 text-brand" /> {v.shareTitle}
            </h2>
            <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{v.shareSub}</p>
            <ShareLinkForm documentId={doc.id} t={v} />
            {links.length > 0 && (
              <div className="mt-4 border-t border-hair pt-3">
                <p className="text-[13px] font-semibold uppercase tracking-wider text-muted">{v.activeLinks}</p>
                <ul className="mt-1 divide-y divide-hair">
                  {links.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 py-2.5 text-[14.5px]">
                      <span className="flex-1">
                        {v.expires} {formatDateTime(l.expiresAt, lang)}
                        <span className="block text-[13px] text-muted">
                          {v.views} {num(l.views, lang)} {v.times}
                        </span>
                      </span>
                      <form action={revokeShareLink}>
                        <input type="hidden" name="id" value={l.id} />
                        <button className="rounded-full px-3 py-1.5 text-[14px] font-medium text-heart hover:bg-heart-50">{v.revoke}</button>
                      </form>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <div className="card divide-y divide-hair overflow-hidden">
            <a href={`${src}?download=1`} className="flex items-center gap-3 px-4 py-3.5 text-[16px] hover:bg-panel/60">
              <Icon name="download" className="size-5 text-brand" /> {v.download}
            </a>
            <form action={toggleKeepForever}>
              <input type="hidden" name="id" value={doc.id} />
              <button className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] hover:bg-panel/60">
                <Icon name="star" className="size-5 text-brand" /> {doc.keepForever ? v.unkeep : v.keepForever}
              </button>
            </form>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {doc.source === "lab" && (
              <form action={markNotMine} className="flex-1">
                <input type="hidden" name="id" value={doc.id} />
                <SubmitButton variant="secondary" size="md" pending="…" confirm={v.notMineConfirm} className="w-full">
                  <Icon name="flag" className="size-4" /> {v.notMine}
                </SubmitButton>
              </form>
            )}
            <form action={deleteOwnDocument} className="flex-1">
              <input type="hidden" name="id" value={doc.id} />
              <SubmitButton variant="danger" size="md" pending="…" confirm={v.deleteConfirm} className="w-full">
                <Icon name="trash" className="size-4" /> {v.delete}
              </SubmitButton>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
