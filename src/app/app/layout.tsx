import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { AppNav } from "./AppNav";

export const metadata = { title: "My reports", robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  const { patient, profiles } = await requirePatient();
  return (
    <div className="min-h-dvh bg-panel pb-28 md:pb-12">
      <header className="no-print sticky top-0 z-30 border-b border-black/5 bg-panel/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[720px] items-center gap-3 px-5">
          <Link href="/app" aria-label="e-Report">
            <LogoMark size={28} />
          </Link>
          <AppNav t={t.app.nav} variant="top" />
          <Link
            href={profiles.length > 1 ? "/app/people" : "/app/more"}
            className="ml-auto flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-[14px] font-medium shadow-sm"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-white">
              {patient.fullName.trim()[0]?.toUpperCase()}
            </span>
            <span className="max-w-[9rem] truncate">{patient.fullName.split(" ")[0]}</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-[720px] px-5 pt-6">{children}</main>
      <AppNav t={t.app.nav} variant="bottom" />
    </div>
  );
}
