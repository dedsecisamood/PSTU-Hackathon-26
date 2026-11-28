import { getT } from "@/i18n/server";
import { DoctorForms } from "./DoctorForms";

export const metadata = { title: "For doctors", robots: { index: true } };

export default async function DoctorPage() {
  const { t } = await getT();
  return (
    <div className="bg-panel">
      <div className="container-x max-w-[560px] py-14 sm:py-20">
        <h1 className="h-display text-[34px] leading-tight sm:text-[42px]">{t.doctor.title}</h1>
        <p className="mt-3 text-[18px] leading-relaxed text-ink-2">{t.doctor.sub}</p>
        <DoctorForms t={t.doctor} />
      </div>
    </div>
  );
}
