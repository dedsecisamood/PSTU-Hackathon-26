import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { activeDocumentCount } from "@/lib/records";
import { site } from "@/lib/site";
import { Notice } from "@/components/ui";
import { AddForm } from "./AddForm";

export default async function AddPage() {
  const { t } = await getT();
  const { patient } = await requirePatient();
  const full = !patient.autoCleanup && (await activeDocumentCount(patient.id)) >= site.freeDocumentLimit;
  return (
    <div className="space-y-5">
      <header>
        <h1 className="h-display text-[30px]">{t.app.add.title}</h1>
        <p className="mt-1 text-[16px] text-ink-2">{t.app.add.sub}</p>
      </header>
      {full ? <Notice tone="warn">{t.app.add.full}</Notice> : <AddForm t={t.app.add} kinds={t.app.kinds} />}
    </div>
  );
}
