import Link from "next/link";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { site } from "@/lib/site";
import { Badge, Icon } from "@/components/ui";
import { switchProfile } from "@/app/actions/patient";

export default async function PeoplePage() {
  const { t } = await getT();
  const p = t.app.people;
  const { patient, profiles } = await requirePatient();
  return (
    <div className="space-y-5">
      <header>
        <h1 className="h-display text-[30px]">{p.title}</h1>
        <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{p.sub}</p>
      </header>
      <ul className="card divide-y divide-hair overflow-hidden">
        {profiles.map((pr) => (
          <li key={pr.id}>
            <form action={switchProfile}>
              <input type="hidden" name="patientId" value={pr.id} />
              <button disabled={pr.id === patient.id} className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left enabled:hover:bg-panel/60">
                <span className="flex size-10 items-center justify-center rounded-full bg-brand text-[16px] font-semibold text-white">
                  {pr.fullName.trim()[0]?.toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold">{pr.fullName}</span>
                  <span className="block font-mono text-[13px] text-muted">{pr.publicId}</span>
                </span>
                {pr.id === patient.id ? <Badge tone="ok">{p.current}</Badge> : <span className="text-[15px] text-brand">{p.switch}</span>}
              </button>
            </form>
          </li>
        ))}
        {profiles.length < site.maxProfilesPerPhone && (
          <li>
            <Link href="/login/profile?new=1" className="flex items-center gap-3.5 px-4 py-3.5 text-[16px] text-brand hover:bg-panel/60">
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-50">
                <Icon name="plus" />
              </span>
              {p.add}
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}
