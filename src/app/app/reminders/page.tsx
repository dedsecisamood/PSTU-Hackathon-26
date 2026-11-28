import { and, asc, desc, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { Badge, Icon } from "@/components/ui";
import { SubmitButton } from "@/components/forms";
import { removeReminder } from "@/app/actions/features";
import { ReminderForm } from "./ReminderForm";
import { dhakaToday } from "@/lib/reminders";

export default async function RemindersPage() {
  const { t, lang } = await getT();
  const r = t.app.reminders;
  const { patient } = await requirePatient();
  const db = await getDb();
  const rows = await db
    .select({ rem: schema.reminders, lab: schema.institutions.name })
    .from(schema.reminders)
    .leftJoin(schema.institutions, eq(schema.reminders.institutionId, schema.institutions.id))
    .where(and(eq(schema.reminders.patientId, patient.id), ne(schema.reminders.status, "cancelled")))
    .orderBy(asc(schema.reminders.dueOn), desc(schema.reminders.createdAt));
  const upcoming = rows.filter((x) => x.rem.status === "scheduled");
  const past = rows.filter((x) => x.rem.status !== "scheduled").reverse().slice(0, 20);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="h-display text-[30px]">{r.title}</h1>
        <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{r.sub}</p>
      </header>

      <section>
        <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">{r.upcoming}</h2>
        {upcoming.length === 0 ? (
          <p className="card p-5 text-center text-[15px] text-muted">{r.empty}</p>
        ) : (
          <ul className="card divide-y divide-hair overflow-hidden">
            {upcoming.map(({ rem, lab }) => (
              <li key={rem.id} className="flex items-center gap-3.5 px-4 py-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
                  <Icon name="bell" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold">{rem.title}</span>
                  <span className="block text-[13.5px] text-muted">
                    {r.due} {formatDate(rem.dueOn, lang)}
                    {lab && ` · ${r.setBy} ${lab}`}
                  </span>
                </span>
                <form action={removeReminder}>
                  <input type="hidden" name="id" value={rem.id} />
                  <SubmitButton variant="ghost" size="md" pending="…" confirm={r.removeConfirm} className="!h-9 !px-3 !text-[14px] !text-heart">
                    {r.remove}
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ReminderForm t={r} tomorrow={dhakaToday(1)} />

      {past.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">{r.past}</h2>
          <ul className="card divide-y divide-hair overflow-hidden">
            {past.map(({ rem }) => (
              <li key={rem.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-ink-2">{rem.title}</span>
                  <span className="block text-[13px] text-muted">{formatDate(rem.dueOn, lang)}</span>
                </span>
                <Badge tone={rem.status === "sent" ? "ok" : "warn"}>{rem.status === "sent" ? r.sent : r.failed}</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
