import { getT } from "@/i18n/server";
import { site } from "@/lib/site";
import { Icon } from "@/components/ui";

export const metadata = { title: "Help" };

export default async function HelpPage() {
  const { t } = await getT();
  const h = t.help;
  return (
    <div className="container-x max-w-[760px] py-14 sm:py-20">
      <h1 className="h-display text-[40px] sm:text-[52px]">{h.title}</h1>
      <p className="mt-3 text-[19px] text-ink-2">{h.sub}</p>
      <div className="mt-10 divide-y divide-hair border-y border-hair">
        {h.faqs.map((f) => (
          <details key={f.q} className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[18px] font-semibold">
              {f.q}
              <Icon name="plus" className="size-5 shrink-0 text-muted transition group-open:rotate-45" />
            </summary>
            <p className="pb-5 pr-8 text-[16.5px] leading-relaxed text-ink-2">{f.a}</p>
          </details>
        ))}
      </div>
      <div className="mt-12 rounded-[var(--radius-card)] bg-panel p-7">
        <h2 className="text-[20px] font-semibold">{h.contactTitle}</h2>
        <p className="mt-2 text-[16px] text-ink-2">{h.contactBody}</p>
        <div className="mt-3 space-y-1 text-[16px]">
          {site.supportPhone && (
            <a className="block text-brand" href={`tel:${site.supportPhone}`}>
              {site.supportPhone}
            </a>
          )}
          {site.supportEmail && (
            <a className="block text-brand" href={`mailto:${site.supportEmail}`}>
              {site.supportEmail}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
