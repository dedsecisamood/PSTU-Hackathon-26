import type { Series } from "@/lib/trends";
import type { Dict } from "@/i18n/dict";
import { formatDate } from "@/lib/format";
import { TrendChart } from "./TrendChart";

function valueLabel(v: number, lang: "en" | "bn") {
  const s = Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
  return lang === "bn" ? s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : s;
}

/** A trend for one test: latest value as the headline, chart, and an all-values table. */
export function TrendCard({ s, t, lang }: { s: Series; t: Dict["app"]["trends"]; lang: "en" | "bn" }) {
  const last = s.points[s.points.length - 1];
  const prev = s.points.length > 1 ? s.points[s.points.length - 2] : null;
  const points = s.points.map((p) => ({
    id: p.id,
    t: new Date(p.date + "T00:00:00Z").getTime(),
    value: p.value,
    dateLabel: formatDate(p.date, lang, { day: "numeric", month: "short", year: "2-digit" }),
    valueLabel: valueLabel(p.value, lang),
    source: p.source ?? t.byYou,
  }));

  return (
    <section className="card overflow-hidden p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="text-[17px] font-semibold">{s.label}</h2>
          <p className="text-[13px] text-muted">{s.unit}</p>
        </div>
        <div className="flex gap-6 text-right">
          {prev && (
            <div>
              <p className="text-[12px] text-muted">{t.previous}</p>
              <p className="text-[17px] font-medium text-ink-2">{valueLabel(prev.value, lang)}</p>
              <p className="text-[12px] text-muted">{formatDate(prev.date, lang)}</p>
            </div>
          )}
          <div>
            <p className="text-[12px] text-muted">{t.latest}</p>
            <p className="text-[26px] font-semibold leading-tight">{valueLabel(last.value, lang)}</p>
            <p className="text-[12px] text-muted">{formatDate(last.date, lang)}</p>
          </div>
        </div>
      </div>
      {s.points.length > 1 && (
        <div className="mt-4">
          <TrendChart points={points} refLow={s.refLow} refHigh={s.refHigh} unit={s.unit} rangeLabel={t.range} />
        </div>
      )}
      <details className="mt-3">
        <summary className="cursor-pointer text-[14px] text-brand">{t.allValues}</summary>
        <table className="mt-2 w-full text-left text-[14px]">
          <thead className="text-[12px] text-muted">
            <tr>
              <th className="py-1.5 font-medium">{t.date}</th>
              <th className="py-1.5 font-medium">{t.value}</th>
              <th className="py-1.5 font-medium">{t.from}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hair tabular-nums">
            {[...s.points].reverse().map((p) => (
              <tr key={p.id}>
                <td className="py-1.5">{formatDate(p.date, lang)}</td>
                <td className="py-1.5 font-medium">
                  {valueLabel(p.value, lang)} <span className="font-normal text-muted">{s.unit}</span>
                </td>
                <td className="py-1.5 text-ink-2">{p.source ?? t.byYou}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
