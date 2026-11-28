import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { formatDate } from "@/lib/format";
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
