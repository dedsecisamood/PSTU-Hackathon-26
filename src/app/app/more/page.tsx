import Link from "next/link";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { maskPhone } from "@/lib/phone";
import { Icon, type IconName } from "@/components/ui";
import { LangToggle } from "@/components/LangToggle";
import { signOut } from "@/app/actions/auth";

export default async function MorePage() {
  const { t } = await getT();
  const m = t.app.more;
  const { patient, phone } = await requirePatient();
  const items: { href: string; label: string; icon: IconName; tone?: string }[] = [
    { href: "/app/trends", label: m.trends, icon: "trend" },
    { href: "/app/reminders", label: m.reminders, icon: "bell" },
    { href: "/app/activity", label: m.activity, icon: "eye" },
    { href: "/app/emergency", label: m.emergency, icon: "heart", tone: "text-heart" },
    { href: "/app/people", label: m.people, icon: "family" },
    { href: "/app/settings", label: m.settings, icon: "settings" },
    { href: "/help", label: m.help, icon: "help" },
  ];
  return (
    <div className="space-y-5">
      <section className="card flex items-center gap-4 p-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand text-[22px] font-semibold text-white">
          {patient.fullName.trim()[0]?.toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[19px] font-semibold">{patient.fullName}</span>
          <span className="block font-mono text-[13.5px] tracking-wider text-muted">
            {patient.publicId} · {maskPhone(phone)}
          </span>
        </span>
      </section>
      <ul className="card divide-y divide-hair overflow-hidden">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="flex items-center gap-3.5 px-4 py-3.5 text-[16px] hover:bg-panel/60">
              <Icon name={it.icon} className={`size-5 ${it.tone ?? "text-brand"}`} />
              <span className="flex-1">{it.label}</span>
              <Icon name="chevron" className="size-5 text-[#c7c7cc]" />
            </Link>
          </li>
        ))}
        <li className="flex items-center gap-3.5 px-4 py-2">
          <Icon name="globe" className="size-5 text-brand" />
          <span className="flex-1 text-[16px]">{t.app.settings.language}</span>
          <LangToggle />
        </li>
      </ul>
      <form action={signOut}>
        <button className="card flex w-full items-center gap-3.5 px-4 py-3.5 text-left text-[16px] text-heart hover:bg-panel/60">
          <Icon name="logout" className="size-5" /> {m.signOut}
        </button>
      </form>
    </div>
  );
}
