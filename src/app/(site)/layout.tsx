import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LangToggle } from "@/components/LangToggle";
import { ButtonLink, Icon } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getPatientPhone } from "@/lib/session";
import { site } from "@/lib/site";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  const signedIn = Boolean(await getPatientPhone());
  const links = [
    { href: "/labs", label: t.nav.labs },
    { href: "/doctor", label: t.nav.doctors },
    { href: "/help", label: t.nav.help },
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/80 backdrop-blur-xl backdrop-saturate-150">
        <div className="container-x flex h-14 items-center gap-2 sm:gap-6">
          <Link href="/" aria-label="e-Report home" className="shrink-0">
            <Logo size={26} />
          </Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Main">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-full px-3 py-1.5 text-[14px] text-ink-2 transition hover:text-ink">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-0.5 md:ml-0">
            <LangToggle />
            <ButtonLink href={signedIn ? "/app" : "/login"} size="md" className="!h-9 !px-3.5 !text-[14px]">
              {signedIn ? t.nav.openApp : t.nav.signIn}
            </ButtonLink>
            <details className="relative md:hidden">
              <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-full hover:bg-panel" aria-label="Menu">
                <Icon name="more" />
              </summary>
              <div className="absolute right-0 top-11 w-56 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-black/5">
                {links.map((l) => (
                  <Link key={l.href} href={l.href} className="block rounded-xl px-3 py-2.5 text-[16px] hover:bg-panel">
                    {l.label}
                  </Link>
                ))}
              </div>
            </details>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-hair bg-panel text-[13px] text-muted">
        <div className="container-x grid gap-10 py-12 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Logo size={24} />
            <p className="mt-3 max-w-xs leading-relaxed">{t.footer.tagline}</p>
            <p className="mt-3 max-w-xs leading-relaxed">{t.footer.notAdvice}</p>
          </div>
          <div>
            <p className="mb-3 font-semibold text-ink">{t.footer.product}</p>
            <ul className="space-y-2">
              <li><Link className="hover:text-ink" href="/login">{t.nav.patients}</Link></li>
              <li><Link className="hover:text-ink" href="/labs">{t.nav.labs}</Link></li>
              <li><Link className="hover:text-ink" href="/doctor">{t.nav.doctors}</Link></li>
              <li><Link className="hover:text-ink" href="/lab/login">{t.footer.labLogin}</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-ink">{t.footer.company}</p>
            <ul className="space-y-2">
              <li><Link className="hover:text-ink" href="/help">{t.nav.help}</Link></li>
              <li><Link className="hover:text-ink" href="/privacy">{t.footer.privacy}</Link></li>
              <li><Link className="hover:text-ink" href="/terms">{t.footer.terms}</Link></li>
              {site.supportEmail && (
                <li><a className="hover:text-ink" href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a></li>
              )}
            </ul>
          </div>
        </div>
        <div className="container-x border-t border-hair py-5">
          © {new Date().getFullYear()} e-Report · {t.footer.madeBy}
        </div>
      </footer>
    </div>
  );
}
