import { getT } from "@/i18n/server";
import { ButtonLink, Icon, type IconName } from "@/components/ui";
import { LeadForm } from "./LeadForm";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.labs.metaTitle, description: t.labs.sub };
}

export default async function LabsPage() {
  const { t } = await getT();
  const l = t.labs;
  const icons: IconName[] = ["doc", "clock", "star", "globe"];
  return (
    <>
      <section>
        <div className="container-x pb-16 pt-14 sm:pb-24 sm:pt-20">
          <p className="text-[15px] font-semibold text-brand">{l.eyebrow}</p>
          <h1 className="h-display mt-3 max-w-4xl text-[42px] leading-[1.05] sm:text-[60px]">{l.h1}</h1>
          <p className="mt-6 max-w-2xl text-[19px] leading-relaxed text-ink-2 sm:text-[21px]">{l.sub}</p>
          <div className="mt-9 flex flex-col items-start gap-3">
            <ButtonLink href="#join" size="lg">
              {l.cta}
            </ButtonLink>
            <p className="text-[14px] text-muted">{l.ctaNote}</p>
          </div>
        </div>
      </section>

      <section className="bg-panel">
        <div className="container-x py-20 sm:py-24">
          <h2 className="h-display text-[32px] sm:text-[42px]">{l.benefitsTitle}</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {l.benefits.map((b, i) => (
              <div key={b.title} className="card p-7">
                <Icon name={icons[i]} className="size-7 text-brand" />
                <h3 className="mt-4 text-[20px] font-semibold">{b.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{b.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="container-x py-20 sm:py-24">
          <h2 className="h-display text-[32px] sm:text-[42px]">{l.flowTitle}</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {l.flow.map((s, i) => (
              <li key={s.title} className="border-t-2 border-brand pt-5">
                <p className="text-[14px] font-semibold text-brand">{i + 1}</p>
                <h3 className="mt-1 text-[19px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-[#0b0b0c] text-white">
        <div className="container-x py-20 sm:py-24">
          <Icon name="shield" className="size-9 text-sky" />
          <h2 className="h-display mt-5 max-w-3xl text-[30px] leading-tight !text-white sm:text-[40px]">{l.safetyTitle}</h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {l.safety.map((s) => (
              <li key={s} className="flex gap-3 rounded-2xl bg-white/[.06] p-5 text-[16.5px] ring-1 ring-white/10">
                <Icon name="check" className="mt-0.5 size-5 shrink-0 text-sky" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <div className="container-x py-20 sm:py-24">
          <h2 className="h-display text-[32px] sm:text-[42px]">{l.pricingTitle}</h2>
          <p className="mt-3 max-w-2xl text-[18px] text-ink-2">{l.pricingSub}</p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {l.plans.map((p, i) => (
              <div key={p.name} className={`rounded-[var(--radius-card)] p-7 ${i === 1 ? "bg-brand text-white" : "bg-panel"}`}>
                <h3 className={`text-[16px] font-semibold ${i === 1 ? "text-white/85" : "text-ink-2"}`}>{p.name}</h3>
                <p className="mt-3 text-[34px] font-semibold tracking-tight">{p.price}</p>
                <p className={`text-[14px] ${i === 1 ? "text-white/75" : "text-muted"}`}>{p.unit}</p>
                <p className={`mt-4 text-[15.5px] leading-relaxed ${i === 1 ? "text-white/90" : "text-ink-2"}`}>{p.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-3xl text-[14.5px] leading-relaxed text-muted">{l.pricingNote}</p>
        </div>
      </section>

      <section id="join" className="scroll-mt-16 bg-panel">
        <div className="container-x grid gap-10 py-20 sm:py-24 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="h-display text-[32px] sm:text-[42px]">{l.formTitle}</h2>
            <p className="mt-3 text-[18px] leading-relaxed text-ink-2">{l.formSub}</p>
          </div>
          <LeadForm t={l.form} />
        </div>
      </section>
    </>
  );
}
