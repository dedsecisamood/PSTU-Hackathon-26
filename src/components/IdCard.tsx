import QRCode from "qrcode";
import { LogoMark } from "./Logo";
import { site } from "@/lib/site";

/** The real, printable e-Report card. 85.6 × 54 mm (credit-card size). */
export async function IdCard({
  name,
  publicId,
  token,
  labels,
}: {
  name: string;
  publicId: string;
  token: string;
  labels: { emergency: string; scan: string };
}) {
  const url = `${site.url}/e/${token}`;
  const svg = await QRCode.toString(url, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#0000" },
  });
  return (
    <div className="id-card relative aspect-[85.6/54] w-full max-w-[400px] overflow-hidden rounded-[18px] bg-white p-[5%] shadow-[var(--shadow-lift)] ring-1 ring-black/5 print:shadow-none">
      <div className="absolute inset-x-0 bottom-0 h-[4%] bg-heart" />
      <div className="flex h-full gap-[5%]">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5">
            <LogoMark size={22} />
            <span className="text-[14px] font-semibold">e-Report</span>
          </div>
          <p className="mt-auto text-[10.5px] font-semibold uppercase tracking-wider text-heart">{labels.emergency}</p>
          <p className="truncate text-[18px] font-semibold leading-tight">{name}</p>
          <p className="mt-0.5 font-mono text-[13px] font-medium tracking-wider text-ink-2">{publicId}</p>
        </div>
        <div className="flex w-[36%] flex-col items-center justify-center">
          <div className="w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="mt-1 text-center text-[9px] leading-tight text-muted">{labels.scan}</p>
        </div>
      </div>
    </div>
  );
}
