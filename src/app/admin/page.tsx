import Link from "next/link";
import { count, desc, eq, isNotNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireAdmin } from "@/lib/session";
import { formatPhone } from "@/lib/phone";
import { LogoMark } from "@/components/Logo";
import { Badge, Icon } from "@/components/ui";
import { labSignOut } from "@/app/actions/lab";
import { setInstitutionStatus, setLeadStatus } from "@/app/actions/admin";
import { NewInstitutionForm } from "./NewInstitutionForm";

export const metadata = { title: "Admin", robots: { index: false } };

function pct(a: number, b: number) {
  return b ? `${Math.round((a / b) * 100)}%` : "—";
}

export default async function Admin() {
  const me = await requireAdmin();
  const db = await getDb();

  const [[patients], [labDocs], [opened], [scans], [sms], [disputed]] = await Promise.all([
    db.select({ n: count() }).from(schema.patients),
    db.select({ n: count() }).from(schema.documents).where(eq(schema.documents.source, "lab")),
    db
      .select({ n: sql<number>`count(distinct ${schema.documents.patientId})`.mapWith(Number) })
      .from(schema.documents)
      .where(isNotNull(schema.documents.firstOpenedAt)),
    db.select({ n: count() }).from(schema.accessLogs).where(eq(schema.accessLogs.action, "view_emergency")),
    db.select({ n: sql<number>`coalesce(sum(${schema.smsLog.segments}),0)`.mapWith(Number) }).from(schema.smsLog).where(eq(schema.smsLog.status, "sent")),
    db.select({ n: count() }).from(schema.documents).where(eq(schema.documents.status, "disputed")),
  ]);
  const withLabReport = await db
    .select({ n: sql<number>`count(distinct ${schema.documents.patientId})`.mapWith(Number) })
    .from(schema.documents)
    .where(eq(schema.documents.source, "lab"));

  const insts = await db
    .select({
      inst: schema.institutions,
      reports: sql<number>`(select count(*) from ${schema.documents} d where d.institution_id = ${schema.institutions.id})`.mapWith(Number),
      opened: sql<number>`(select count(*) from ${schema.documents} d where d.institution_id = ${schema.institutions.id} and d.first_opened_at is not null)`.mapWith(Number),
      linked: sql<number>`(select count(*) from ${schema.institutionLinks} l where l.institution_id = ${schema.institutions.id})`.mapWith(Number),
    })
    .from(schema.institutions)
    .orderBy(desc(schema.institutions.createdAt));
  const leads = await db.select().from(schema.leads).orderBy(desc(schema.leads.createdAt)).limit(100);

  const kpis = [
    ["Patients", String(patients.n)],
    ["Lab reports sent", String(labDocs.n)],
    ["Patients who opened a report", pct(opened.n, withLabReport[0]?.n ?? 0), "Target: 70% or more"],
    ["Card scans", String(scans.n)],
    ["SMS segments sent", String(sms.n)],
    ["Reports flagged “not mine”", String(disputed.n), "Must be 0 unresolved"],
  ];

  return (
    <div className="min-h-dvh bg-panel pb-16">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-3 px-5">
          <LogoMark size={28} />
          <span className="font-semibold">e-Report Admin</span>
          <span className="ml-auto text-[13.5px] text-muted">{me.email}</span>
          <form action={labSignOut}>
            <button className="flex size-9 items-center justify-center rounded-full hover:bg-panel" aria-label="Sign out">
              <Icon name="logout" />
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-[1080px] space-y-8 px-5 pt-6">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {kpis.map(([k, v, hint]) => (
            <div key={k} className="card p-5">
              <p className="text-[30px] font-semibold tracking-tight">{v}</p>
              <p className="text-[14px] text-ink-2">{k}</p>
              {hint && <p className="mt-1 text-[12.5px] text-muted">{hint}</p>}
            </div>
          ))}
        </section>

        <section>
          <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">Labs & clinics</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-[14.5px]">
              <thead className="text-[12.5px] uppercase tracking-wider text-muted">
                <tr className="border-b border-hair">
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">City</th>
                  <th className="px-4 py-3 font-semibold">Linked</th>
                  <th className="px-4 py-3 font-semibold">Reports</th>
                  <th className="px-4 py-3 font-semibold">Opened</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hair">
                {insts.map(({ inst, reports, opened, linked }) => (
                  <tr key={inst.id}>
                    <td className="px-4 py-3 font-medium">
                      {inst.name} <span className="text-muted">· {inst.kind}</span>
                    </td>
                    <td className="px-4 py-3">{inst.city}</td>
                    <td className="px-4 py-3">{linked}</td>
                    <td className="px-4 py-3">{reports}</td>
                    <td className="px-4 py-3">{pct(opened, reports)}</td>
                    <td className="px-4 py-3">
                      <form action={setInstitutionStatus} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={inst.id} />
                        <select name="status" defaultValue={inst.status} className="rounded-lg border border-line bg-white px-2 py-1 text-[13.5px]">
                          <option value="pilot">free period</option>
                          <option value="active">active</option>
                          <option value="paused">paused</option>
                        </select>
                        <button className="text-[13px] text-brand">Save</button>
                      </form>
                    </td>
                  </tr>
                ))}
                {insts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-muted">
                      No labs yet. Add the first one below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <NewInstitutionForm />

        <section>
          <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">
            Partner requests from <Link href="/labs" className="text-brand">/labs</Link>
          </h2>
          <ul className="card divide-y divide-hair overflow-hidden">
            {leads.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {l.institutionName} <span className="font-normal text-muted">· {l.kind} · {l.city}</span>
                  </span>
                  <span className="block text-[14px] text-ink-2">
                    {l.contactName} · <a className="text-brand" href={`tel:+${l.phone}`}>{formatPhone(l.phone)}</a>
                    {l.reportsPerDay && <> · ~{l.reportsPerDay}/day</>}
                  </span>
                  {l.message && <span className="mt-1 block text-[13.5px] text-muted">{l.message}</span>}
                </span>
                <Badge tone={l.status === "signed" ? "ok" : l.status === "new" ? "brand" : "muted"}>{l.status}</Badge>
                <form action={setLeadStatus} className="flex items-center gap-1.5">
                  <input type="hidden" name="id" value={l.id} />
                  <select name="status" defaultValue={l.status} className="rounded-lg border border-line bg-white px-2 py-1 text-[13.5px]">
                    <option value="new">new</option>
                    <option value="contacted">contacted</option>
                    <option value="signed">signed</option>
                    <option value="declined">declined</option>
                  </select>
                  <button className="text-[13px] text-brand">Save</button>
                </form>
              </li>
            ))}
            {leads.length === 0 && <li className="px-4 py-6 text-center text-muted">No requests yet.</li>}
          </ul>
        </section>
      </main>
    </div>
  );
}
