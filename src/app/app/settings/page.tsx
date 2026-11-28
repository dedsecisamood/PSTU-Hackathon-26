import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { SettingsForms } from "./SettingsForms";

export default async function SettingsPage() {
  const { t } = await getT();
  const { patient } = await requirePatient();
  return (
    <div className="space-y-5">
      <h1 className="h-display text-[30px]">{t.app.settings.title}</h1>
      <SettingsForms t={t.app.settings} autoCleanup={patient.autoCleanup} name={patient.fullName} />
    </div>
  );
}
