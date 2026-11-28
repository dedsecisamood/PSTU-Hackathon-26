import QRCode from "qrcode";
import { LogoMark } from "./Logo";
import { Icon } from "./ui";
import type { Dict } from "@/i18n/dict";
import { site } from "@/lib/site";

/** A phone showing the SMS arriving over the report list. Pure HTML, no images. */
export function PhoneMock({ t }: { t: Dict }) {
  const host = site.url.replace(/^https?:\/\//, "");
  return (
    <div className="relative mx-auto w-[290px] sm:w-[310px]">
      <div className="rounded-[46px] bg-[#1d1d1f] p-[10px] shadow-[var(--shadow-lift)]">
        <div className="relative h-[600px] overflow-hidden rounded-[37px] bg-panel">
          <div className="absolute left-1/2 top-2.5 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
          <div className="px-5 pt-14">
            <div className="flex items-center justify-between">
              <p className="h-display text-[26px]">{t.home.mockListTitle}</p>
              <LogoMark size={26} />
            </div>
            <div className="mt-4 space-y-2.5">
              {t.home.mockItems.map((it, i) => (
                <div key={it.title} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                  <span className={`flex size-10 items-center justify-center rounded-xl ${i === 0 ? "bg-brand text-white" : "bg-brand-50 text-brand"}`}>
                    <Icon name="doc" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{it.title}</span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {it.lab} · {it.date}
                    </span>
                  </span>
                  {i === 0 && (
                    <span className="rounded-full bg-heart px-2 py-0.5 text-[11px] font-semibold text-white">{t.home.mockNew}</span>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white p-3.5 text-[13px] font-medium shadow-sm">
                <Icon name="share" className="mb-2 size-5 text-brand" />
                {t.app.shareCta}
              </div>
              <div className="rounded-2xl bg-white p-3.5 text-[13px] font-medium shadow-sm">
                <Icon name="card" className="mb-2 size-5 text-heart" />
                {t.app.cardCta}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* SMS notification */}
      <div className="absolute -left-4 top-[74px] w-[300px] rounded-[20px] bg-white/90 p-3.5 shadow-[var(--shadow-lift)] ring-1 ring-black/5 backdrop-blur-xl sm:-left-10 sm:w-[320px]">
        <div className="flex items-center gap-2 text-[12px] text-muted">
          <span className="flex size-5 items-center justify-center rounded-md bg-ok text-white">
            <Icon name="sms" className="size-3.5" />
          </span>
          <span className="font-medium uppercase tracking-wide">SMS</span>
          <span className="ml-auto">{t.home.mockSmsTime}</span>
        </div>
        <p className="mt-1.5 text-[14px] leading-snug text-ink">
          {t.home.mockSms} {host}/app
        </p>
      </div>
    </div>
  );
}

/** The physical e-Report card, front side. */
export async function CardMock({ t, name = "Ayesha Rahman", id = "ER-7K3M9Q" }: { t: Dict; name?: string; id?: string }) {
  const svg = await QRCode.toString(`${site.url}/help`, { type: "svg", margin: 0, color: { dark: "#1d1d1f", light: "#0000" } });
  return (
    <div className="relative aspect-[85.6/54] w-full max-w-[400px] overflow-hidden rounded-[18px] bg-white p-5 shadow-[var(--shadow-lift)] ring-1 ring-black/5">
      <div className="absolute inset-x-0 bottom-0 h-2 bg-heart" />
      <div className="flex h-full gap-4">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5">
            <LogoMark size={22} />
            <span className="text-[14px] font-semibold">e-Report</span>
          </div>
          <p className="mt-auto text-[11px] font-medium uppercase tracking-wider text-heart">{t.home.cardEmergency}</p>
          <p className="truncate text-[19px] font-semibold leading-tight">{name}</p>
          <p className="mt-0.5 font-mono text-[13px] tracking-wider text-muted">{id}</p>
        </div>
        <div className="flex w-[34%] flex-col items-center justify-center">
          <div className="w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="mt-1.5 text-center text-[9.5px] leading-tight text-muted">{t.home.cardScan}</p>
        </div>
      </div>
    </div>
  );
}
