import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requireLabStaff } from "@/lib/session";
import { activeCard } from "@/lib/records";
import { IdCard } from "@/components/IdCard";
import { PrintButton } from "@/components/PrintButton";
import { Icon, buttonClass } from "@/components/ui";

export default async function PrintCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { t, lang } = await getT();
  const { institution } = await requireLabStaff();
  const db = await getDb();
  const [row] = await db
    .select({ patient: schema.patients })
    .from(schema.patients)
    .innerJoin(
      schema.institutionLinks,
      and(eq(schema.institutionLinks.patientId, schema.patients.id), eq(schema.institutionLinks.institutionId, institution.id)),
    )
    .where(eq(schema.patients.id, id))
    .limit(1);
  if (!row || row.patient.deletedAt) notFound();
  const card = await activeCard(id);
  // Card labels always print in the patient's SMS language.
  const labels =
    row.patient.language === "bn" || lang === "bn"
      ? { emergency: "জরুরি তথ্য", scan: "জরুরি অবস্থায় স্ক্যান করুন" }
      : { emergency: t.home.cardEmergency, scan: t.home.cardScan };

  return (
    <div className="mx-auto max-w-[560px] space-y-6">
      <Link href={`/lab/patient/${id}`} className="no-print -ml-1 inline-flex items-center gap-1 text-[15px] text-brand">
        <Icon name="back" className="size-5" /> {t.common.back}
      </Link>
      <div className="flex justify-center">
        <IdCard name={row.patient.fullName} publicId={row.patient.publicId} token={card.token} labels={labels} />
      </div>
      <PrintButton className={buttonClass("primary", "lg", "no-print w-full")}>
        <Icon name="print" className="size-5" /> {t.lab.printCard}
      </PrintButton>
    </div>
  );
}
