import { getT } from "@/i18n/server";
import { requirePatient } from "@/lib/session";
import { loadSeries } from "@/lib/trends";
import { TrendCard } from "@/components/TrendCard";
import { Icon } from "@/components/ui";

export default async function TrendsPage() {
  const { t, lang } = await getT();
  const tr = t.app.trends;
  const { patient } = await requirePatient();
  const series = await loadSeries(patient.id);
  return (
    <div className="space-y-5">
      <header>
        <h1 className="h-display text-[30px]">{tr.title}</h1>
        <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{tr.sub}</p>
      </header>
      {series.length === 0 ? (
        <section className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand">
            <Icon name="trend" className="size-7" />
          </span>
          <p className="mt-5 max-w-sm text-[15.5px] leading-relaxed text-ink-2">{tr.empty}</p>
        </section>
      ) : (
        <>
          {series.map((s) => (
            <TrendCard key={s.key} s={s} t={tr} lang={lang} />
          ))}
          <p className="px-1 text-[14px] text-muted">{tr.noAdvice}</p>
        </>
      )}
    </div>
  );
}
