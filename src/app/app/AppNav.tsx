"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

const items: { href: string; key: keyof Dict["app"]["nav"]; icon: IconName }[] = [
  { href: "/app", key: "reports", icon: "doc" },
  { href: "/app/add", key: "add", icon: "plus" },
  { href: "/app/share", key: "share", icon: "share" },
  { href: "/app/card", key: "card", icon: "card" },
  { href: "/app/more", key: "more", icon: "more" },
];

export function AppNav({ t, variant }: { t: Dict["app"]["nav"]; variant: "top" | "bottom" }) {
  const path = usePathname();
  const active = (href: string) => (href === "/app" ? path === "/app" || path.startsWith("/app/reports") : path.startsWith(href));

  if (variant === "top") {
    return (
      <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="App">
        {items.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active(it.href) ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-[14px] transition ${active(it.href) ? "bg-white font-semibold text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}
          >
            {t[it.key]}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      aria-label="App"
    >
      <div className="mx-auto grid max-w-[520px] grid-cols-5">
        {items.map((it) => {
          const on = active(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${on ? "text-brand" : "text-muted"}`}
            >
              {it.key === "add" ? (
                <span className="flex size-6 items-center justify-center rounded-full bg-brand text-white">
                  <Icon name="plus" className="size-4" />
                </span>
              ) : (
                <Icon name={it.icon} className="size-6" />
              )}
              {t[it.key]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
