import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { formatDateTime } from "@/lib/format";
import { Icon, type IconName } from "@/components/ui";

const actorIcon: Record<string, IconName> = { emergency: "card", doctor: "heart", lab: "lab", patient: "phone", link: "link" };

export default async function ActivityPage() {
  const { t, lang } = await getT();
  const a = t.app.activity;
  const { patient } = await requirePatient();
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.accessLogs)
    .where(eq(schema.accessLogs.patientId, patient.id))
    .orderBy(desc(schema.accessLogs.createdAt))
    .limit(200);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="h-display text-[30px]">{a.title}</h1>
        <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{a.sub}</p>
      </header>
      {rows.length === 0 ? (
        <p className="card p-6 text-center text-[15px] text-muted">{a.empty}</p>
      ) : (
        <ul className="card divide-y divide-hair overflow-hidden">
          {rows.map((r) => (
            <li key={r.id} className="flex gap-3.5 px-4 py-3.5">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${r.actor === "emergency" ? "bg-heart-50 text-heart" : r.actor === "doctor" ? "bg-brand-50 text-brand" : "bg-panel text-ink-2"}`}
              >
                <Icon name={actorIcon[r.actor]} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15.5px] font-semibold">
                  {r.actorLabel || a.actors[r.actor]}
                </span>
                <span className="block text-[14px] text-ink-2">{a.actions[r.action]}</span>
                <span className="block text-[12.5px] text-muted">{formatDateTime(r.createdAt, lang)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
