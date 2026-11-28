import { ButtonLink, Icon, type IconName } from "@/components/ui";
import { CardMock, PhoneMock } from "@/components/mockups";
import { getT } from "@/i18n/server";

export default async function Home() {
  const { t } = await getT();
  const h = t.home;
  const stepIcons: IconName[] = ["lab", "sms", "phone", "share"];
  const privacyIcons: IconName[] = ["lock", "eye", "shield", "ban"];

  return (
    <>
      {/* Hero */}
      <section className="overflow-hidden">
        <div className="container-x grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:pb-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-[13px] font-medium text-brand-600">
              <span className="size-1.5 rounded-full bg-brand" />
              {h.eyebrow}
            </p>
            <h1 className="h-display mt-5 text-[44px] leading-[1.04] sm:text-[60px] lg:text-[68px]">{h.h1}</h1>
            <p className="mt-6 max-w-[34rem] text-[19px] leading-relaxed text-ink-2 sm:text-[21px]">{h.sub}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/login" size="lg">
                {h.ctaPrimary}
              </ButtonLink>
              <ButtonLink href="/labs" size="lg" variant="secondary">
                {h.ctaSecondary}
              </ButtonLink>
            </div>
            <p className="mt-5 max-w-md text-[14px] leading-relaxed text-muted">{h.ctaNote}</p>
          </div>
          <div className="pt-4 lg:pt-0">
            <PhoneMock t={t} />
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="bg-panel">
        <div className="container-x py-20 sm:py-28">
          <h2 className="h-display max-w-3xl text-[34px] leading-tight sm:text-[48px]">{h.problemTitle}</h2>
          <ol className="mt-12 grid gap-4 sm:grid-cols-3">
            {h.problems.map((p, i) => (
              <li key={p} className="card p-7">
                <span className="text-[15px] font-semibold text-muted">0{i + 1}</span>
                <p className="mt-3 text-[19px] leading-snug">{p}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-2xl text-[17px] leading-relaxed text-ink-2">
            {h.problemStat} <span className="text-muted">— {h.problemSource}</span>
          </p>
        </div>
      </section>

      {/* How it works */}
      <section id="how">
        <div className="container-x py-20 sm:py-28">
          <h2 className="h-display text-[34px] sm:text-[48px]">{h.howTitle}</h2>
          <p className="mt-4 max-w-2xl text-[19px] leading-relaxed text-ink-2">{h.howSub}</p>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {h.steps.map((s, i) => (
              <li key={s.title}>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand">
                  <Icon name={stepIcons[i]} className="size-6" />
                </span>
                <p className="mt-5 text-[13px] font-semibold uppercase tracking-wider text-muted">{i + 1}</p>
                <h3 className="mt-1 text-[20px] font-semibold leading-snug">{s.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* QR card */}
      <section className="bg-[#fbfbfd]">
        <div className="container-x grid items-center gap-14 py-20 sm:py-28 lg:grid-cols-2">
          <div>
            <p className="text-[15px] font-semibold text-heart">{h.cardEyebrow}</p>
            <h2 className="h-display mt-3 text-[34px] leading-tight sm:text-[46px]">{h.cardTitle}</h2>
            <p className="mt-5 text-[18px] leading-relaxed text-ink-2">{h.cardBody}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {h.cardFields.map((f) => (
                <li key={f} className="rounded-full bg-heart-50 px-3.5 py-1.5 text-[14px] font-medium text-heart">
                  {f}
                </li>
              ))}
            </ul>
            <ul className="mt-8 space-y-3">
              {h.cardPoints.map((p) => (
                <li key={p} className="flex gap-3 text-[17px]">
                  <Icon name="check" className="mt-0.5 size-5 shrink-0 text-ok" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex justify-center lg:justify-end">
            <div className="w-full max-w-[400px] -rotate-3 transition hover:rotate-0">
              <CardMock t={t} />
            </div>
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section className="bg-[#0b0b0c] text-white">
        <div className="container-x py-20 sm:py-28">
          <h2 className="h-display text-[34px] !text-white sm:text-[48px]">{h.privacyTitle}</h2>
          <p className="mt-4 max-w-2xl text-[19px] leading-relaxed text-white/70">{h.privacySub}</p>
          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {h.privacy.map((p, i) => (
              <div key={p.title} className="rounded-[var(--radius-card)] bg-white/[.06] p-7 ring-1 ring-white/10">
                <Icon name={privacyIcons[i]} className="size-7 text-sky" />
                <h3 className="mt-5 text-[20px] font-semibold">{p.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-white/70">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Family + Doctors */}
      <section>
        <div className="container-x grid gap-4 py-20 sm:py-28 md:grid-cols-2">
          <div className="rounded-[var(--radius-card)] bg-panel p-8 sm:p-10">
            <Icon name="family" className="size-8 text-brand" />
            <h2 className="h-display mt-6 text-[28px] leading-tight sm:text-[32px]">{h.familyTitle}</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-ink-2">{h.familyBody}</p>
          </div>
          <div className="rounded-[var(--radius-card)] bg-panel p-8 sm:p-10" id="doctors">
            <Icon name="heart" className="size-8 text-heart" />
            <h2 className="h-display mt-6 text-[28px] leading-tight sm:text-[32px]">{h.doctorTitle}</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-ink-2">{h.doctorBody}</p>
            <ButtonLink href="/doctor" variant="ghost" className="-ml-5 mt-4">
              {h.doctorCta} <Icon name="arrow" className="size-4" />
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Labs */}
      <section className="pb-20 sm:pb-28">
        <div className="container-x">
          <div className="flex flex-col items-start gap-6 rounded-[28px] bg-brand-50 p-8 sm:p-12 md:flex-row md:items-center">
            <div className="flex-1">
              <h2 className="h-display text-[28px] sm:text-[34px]">{h.labTitle}</h2>
              <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-ink-2">{h.labBody}</p>
            </div>
            <ButtonLink href="/labs" size="lg">
              {h.labCta}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-hair">
        <div className="container-x py-20 text-center sm:py-28">
          <h2 className="h-display mx-auto max-w-2xl text-[34px] leading-tight sm:text-[48px]">{h.finalTitle}</h2>
          <p className="mt-4 text-[19px] text-ink-2">{h.finalBody}</p>
          <ButtonLink href="/login" size="lg" className="mt-8">
            {h.finalCta}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
