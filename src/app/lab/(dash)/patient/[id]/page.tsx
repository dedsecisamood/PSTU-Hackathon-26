import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requireLabStaff } from "@/lib/session";
import { maskPhone } from "@/lib/phone";
import { Badge, ButtonLink, Icon, Notice } from "@/components/ui";
import { LinkForms, UploadForm } from "./forms";

export default async function LabPatient({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { t } = await getT();
  const l = t.lab;
  const { institution } = await requireLabStaff();
  const db = await getDb();
  const [row] = await db
    .select({ patient: schema.patients, linkedAt: schema.institutionLinks.linkedAt })
    .from(schema.patients)
    .leftJoin(
      schema.institutionLinks,
      and(eq(schema.institutionLinks.patientId, schema.patients.id), eq(schema.institutionLinks.institutionId, institution.id)),
    )
    .where(eq(schema.patients.id, id))
    .limit(1);
  if (!row || row.patient.deletedAt) notFound();
  const { patient } = row;
  const linked = Boolean(row.linkedAt);
  const created = (await searchParams).created === "1";

  return (
    <div className="mx-auto max-w-[640px] space-y-5">
      <Link href="/lab" className="-ml-1 inline-flex items-center gap-1 text-[15px] text-brand">
        <Icon name="back" className="size-5" /> {t.common.back}
      </Link>

      <section className="card flex items-center gap-4 p-5">
        <span className="flex size-12 items-center justify-center rounded-full bg-brand text-[19px] font-semibold text-white">
          {patient.fullName.trim()[0]?.toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[20px] font-semibold">{patient.fullName}</span>
          <span className="block text-[14px] text-muted">
            <span className="font-mono">{patient.publicId}</span> · {maskPhone(patient.phone)} · {patient.dateOfBirth}
          </span>
        </span>
        {linked ? <Badge tone="ok">{l.linked}</Badge> : <Badge tone="muted">{l.notLinked}</Badge>}
      </section>

      {created && <Notice tone="ok">✓ {patient.publicId}</Notice>}

      {linked ? (
        <>
          <UploadForm t={l} patientId={patient.id} />
          <ButtonLink href={`/lab/card/${patient.id}`} variant="secondary" className="w-full">
            <Icon name="print" className="size-4" /> {l.printCard}
          </ButtonLink>
        </>
      ) : (
        <LinkForms t={l} patientId={patient.id} />
      )}
    </div>
  );
}
