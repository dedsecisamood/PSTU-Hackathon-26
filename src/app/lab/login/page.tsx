import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/i18n/server";
import { getStaff } from "@/lib/session";
import { Logo } from "@/components/Logo";
import { LangToggle } from "@/components/LangToggle";
import { Notice } from "@/components/ui";
import { LabLoginForm } from "./LabLoginForm";

export const metadata = { title: "Lab sign in", robots: { index: false } };

export default async function LabLogin({ searchParams }: { searchParams: Promise<{ paused?: string }> }) {
  const row = await getStaff();
  const paused = (await searchParams).paused === "1";
  if (row && !paused) redirect(row.staff.role === "admin" ? "/admin" : "/lab");
  const { t } = await getT();
  return (
    <div className="flex min-h-dvh flex-col bg-panel">
      <header className="container-x flex h-14 items-center justify-between">
        <Link href="/">
          <Logo size={26} />
        </Link>
        <LangToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-5 pb-16">
        <div className="card w-full max-w-[420px] p-7 sm:p-9">
          <h1 className="h-display text-[28px]">{t.lab.signInTitle}</h1>
          <p className="mt-2 text-[16px] text-ink-2">{t.lab.signInSub}</p>
          {paused && (
            <div className="mt-5">
              <Notice tone="warn">{t.lab.paused}</Notice>
            </div>
          )}
          <LabLoginForm t={t.lab} />
        </div>
      </main>
    </div>
  );
}
