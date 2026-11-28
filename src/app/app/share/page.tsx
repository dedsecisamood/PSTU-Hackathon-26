import { cookies } from "next/headers";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { site } from "@/lib/site";
import { formatTime } from "@/lib/format";
import { SubmitButton } from "@/components/forms";
import { Icon, Notice } from "@/components/ui";
import { createShareCode, revokeShareCodes } from "@/app/actions/patient";

export default async function SharePage() {
  const { t, lang } = await getT();
  const s = t.app.share;
  const { patient } = await requirePatient();
  const db = await getDb();
  const [grant] = await db
    .select()
    .from(schema.shareGrants)
    .where(
      and(
        eq(schema.shareGrants.patientId, patient.id),
        eq(schema.shareGrants.via, "app"),
        isNull(schema.shareGrants.revokedAt),
        gt(schema.shareGrants.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(schema.shareGrants.createdAt))
    .limit(1);
  const code = grant ? (await cookies()).get("er_share")?.value : undefined;
  const host = site.url.replace(/^https?:\/\//, "");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="h-display text-[30px]">{s.title}</h1>
        <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{s.sub}</p>
      </header>

      {grant && code ? (
        <section className="card p-6 text-center">
          <p className="font-mono text-[52px] font-semibold leading-none tracking-[0.18em] text-ink" aria-label={code.split("").join(" ")}>
            {code.slice(0, 3)} {code.slice(3)}
          </p>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[15px] text-muted">
            <Icon name="clock" className="size-4" />
            {s.validFor} {formatTime(grant.expiresAt, lang)}
          </p>
          <p className="mt-5 rounded-2xl bg-panel px-4 py-3 text-[15px]">
            {s.doctorPage} <span className="font-semibold">{host}/doctor</span>
          </p>
          {grant.usedAt && (
            <div className="mt-4">
              <Notice tone="info">{s.used}</Notice>
            </div>
          )}
          <form action={revokeShareCodes} className="mt-5">
            <SubmitButton variant="danger" size="md" pending="…" className="w-full">
              {s.revoke}
            </SubmitButton>
          </form>
        </section>
      ) : (
        <form action={createShareCode}>
          <SubmitButton pending={s.creating}>{s.create}</SubmitButton>
        </form>
      )}

      <section className="card p-5">
        <h2 className="text-[17px] font-semibold">{s.howTitle}</h2>
        <ul className="mt-3 space-y-2.5">
          {s.how.map((h) => (
            <li key={h} className="flex gap-2.5 text-[15.5px] text-ink-2">
              <Icon name="check" className="mt-0.5 size-5 shrink-0 text-ok" />
              {h}
            </li>
          ))}
        </ul>
      </section>
      <p className="px-1 text-[14px] text-muted">{s.orShow}</p>
    </div>
  );
}
