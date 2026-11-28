import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { EmergencyForm } from "./EmergencyForm";

export default async function EmergencyPage() {
  const { t } = await getT();
  const { patient } = await requirePatient();
  const db = await getDb();
  const [ep] = await db.select().from(schema.emergencyProfiles).where(eq(schema.emergencyProfiles.patientId, patient.id)).limit(1);
  return (
    <div className="space-y-5">
      <header>
        <h1 className="h-display text-[30px]">{t.app.emergency.title}</h1>
        <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{t.app.emergency.sub}</p>
      </header>
      <EmergencyForm
        t={t.app.emergency}
        initial={{
          bloodGroup: ep?.bloodGroup ?? "",
          allergies: ep?.allergies ?? "",
          medications: ep?.medications ?? "",
          conditions: ep?.conditions ?? "",
          contactName: ep?.contactName ?? "",
          contactPhone: ep?.contactPhone ? "0" + ep.contactPhone.slice(3) : "",
          visible: ep?.visible ?? { bloodGroup: true, allergies: true, medications: true, conditions: true, contact: true },
        }}
      />
    </div>
  );
}
