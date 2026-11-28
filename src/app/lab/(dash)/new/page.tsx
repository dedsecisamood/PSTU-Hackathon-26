import Link from "next/link";
import { getT } from "@/i18n/server";
import { requireLabStaff } from "@/lib/session";
import { Icon } from "@/components/ui";
import { NewPatientForm } from "./NewPatientForm";

export default async function NewPatient({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const { t } = await getT();
  await requireLabStaff();
  const phone = (await searchParams).phone ?? "";
  return (
    <div className="mx-auto max-w-[560px] space-y-5">
      <Link href="/lab" className="-ml-1 inline-flex items-center gap-1 text-[15px] text-brand">
        <Icon name="back" className="size-5" /> {t.common.back}
      </Link>
      <div className="card p-6 sm:p-8">
        <h1 className="h-display text-[26px]">{t.lab.newTitle}</h1>
        <p className="mt-1 text-[15.5px] text-ink-2">{t.lab.newSub}</p>
        <NewPatientForm t={t} phone={phone} />
      </div>
    </div>
  );
}
