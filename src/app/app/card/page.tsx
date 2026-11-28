import Link from "next/link";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { activeCard } from "@/lib/records";
import { IdCard } from "@/components/IdCard";
import { SubmitButton } from "@/components/forms";
import { Icon, Notice } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { blockCard } from "@/app/actions/patient";

export default async function CardPage({ searchParams }: { searchParams: Promise<{ blocked?: string }> }) {
  const { t } = await getT();
  const c = t.app.card;
  const { patient } = await requirePatient();
  const card = await activeCard(patient.id);
  const justBlocked = (await searchParams).blocked === "1";

  return (
    <div className="space-y-5">
      <header className="no-print">
        <h1 className="h-display text-[30px]">{c.title}</h1>
        <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{c.sub}</p>
      </header>
      {justBlocked && (
        <div className="no-print">
          <Notice tone="ok">{c.blocked}</Notice>
        </div>
      )}

      <div className="flex justify-center py-2">
        <IdCard
          name={patient.fullName}
          publicId={patient.publicId}
          token={card.token}
          labels={{ emergency: t.home.cardEmergency, scan: t.home.cardScan }}
        />
      </div>

      <div className="no-print card divide-y divide-hair overflow-hidden">
        <PrintButton className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] hover:bg-panel/60">
          <Icon name="print" className="size-5 text-brand" /> {c.print}
        </PrintButton>
        <Link href={`/e/${card.token}?preview=1`} target="_blank" className="flex items-center gap-3 px-4 py-3.5 text-[16px] hover:bg-panel/60">
          <Icon name="eye" className="size-5 text-brand" /> {c.preview}
        </Link>
        <Link href="/app/emergency" className="flex items-center gap-3 px-4 py-3.5 text-[16px] hover:bg-panel/60">
          <Icon name="heart" className="size-5 text-heart" /> {c.editEmergency}
        </Link>
      </div>

      <form action={blockCard} className="no-print">
        <SubmitButton variant="danger" size="md" pending="…" confirm={c.blockConfirm} className="w-full">
          <Icon name="ban" className="size-4" /> {c.block}
        </SubmitButton>
      </form>
    </div>
  );
}
