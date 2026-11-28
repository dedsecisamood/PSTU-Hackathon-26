import Link from "next/link";
import { getT } from "@/i18n/server";
import { requireLabStaff } from "@/lib/session";
import { LogoMark } from "@/components/Logo";
import { LangToggle } from "@/components/LangToggle";
import { Icon } from "@/components/ui";
import { labSignOut } from "@/app/actions/lab";

export const metadata = { title: "Lab", robots: { index: false } };

export default async function LabLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  const { staff, institution } = await requireLabStaff();
  return (
    <div className="min-h-dvh bg-panel pb-16">
      <header className="no-print sticky top-0 z-30 border-b border-black/5 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-3 px-5">
          <Link href="/lab" className="flex min-w-0 items-center gap-2.5">
            <LogoMark size={28} />
            <span className="truncate text-[16px] font-semibold">{institution.name}</span>
          </Link>
          <nav className="ml-4 hidden items-center gap-1 text-[14px] sm:flex">
            <Link href="/lab" className="rounded-full px-3 py-1.5 text-ink-2 hover:text-ink">
              {t.lab.searchTitle}
            </Link>
            {staff.role === "manager" && (
              <Link href="/lab/staff" className="rounded-full px-3 py-1.5 text-ink-2 hover:text-ink">
                {t.lab.staffTitle}
              </Link>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <span className="hidden text-[13.5px] text-muted md:inline">{staff.name}</span>
            <LangToggle />
            <form action={labSignOut}>
              <button className="flex size-9 items-center justify-center rounded-full text-ink-2 hover:bg-panel" aria-label={t.lab.signOut} title={t.lab.signOut}>
                <Icon name="logout" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1080px] px-5 pt-6">{children}</main>
    </div>
  );
}
