"use client";

import { useActionState, useEffect, useRef } from "react";
import { confirmLink, sendLinkCode, uploadLabReport, type FormState } from "@/app/actions/lab";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";
import { ResultRows } from "@/components/ResultRows";
import { MAX_RESULTS_PER_REPORT } from "@/lib/analytes";

export function LinkForms({ t, patientId }: { t: Dict["lab"]; patientId: string }) {
  const [sent, send] = useActionState<FormState, FormData>(sendLinkCode, {});
  const [linked, link] = useActionState<FormState, FormData>(confirmLink, {});
  return (
    <section className="card space-y-5 p-6">
      <form action={send} className="space-y-3">
        <input type="hidden" name="patientId" value={patientId} />
        <SubmitButton variant={sent.info ? "secondary" : "primary"} pending="…">
          {t.linkSend}
        </SubmitButton>
        {sent.info && <Notice tone="info">{sent.info}</Notice>}
        {sent.error && <Notice tone="error">{sent.error}</Notice>}
      </form>
      {sent.info && (
        <form action={link} className="space-y-3 border-t border-hair pt-5">
          <input type="hidden" name="patientId" value={patientId} />
          <label className="block">
            <span className="field-label">{t.linkCode}</span>
            <input
              name="code"
              inputMode="numeric"
              maxLength={7}
              required
              autoFocus
              autoComplete="off"
              className="field-input text-center font-mono text-[26px] tracking-[0.4em]"
            />
          </label>
          {linked.error && <Notice tone="error">{linked.error}</Notice>}
          <SubmitButton pending="…">{t.linkConfirm}</SubmitButton>
        </form>
      )}
    </section>
  );
}

export function UploadForm({ t, patientId }: { t: Dict["lab"]; patientId: string }) {
  const [state, action] = useActionState<FormState, FormData>(uploadLabReport, {});
  const form = useRef<HTMLFormElement>(null);
  const today = new Date().toISOString().slice(0, 10);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="card space-y-5 p-6">
      <h2 className="text-[19px] font-semibold">{t.uploadTitle}</h2>
      <input type="hidden" name="patientId" value={patientId} />
      <label className="block">
        <span className="field-label">{t.file}</span>
        <input
          name="file"
          type="file"
          accept="application/pdf"
          required
          className="block w-full rounded-xl border border-dashed border-line bg-panel p-4 text-[15px] file:mr-4 file:rounded-full file:border-0 file:bg-brand file:px-4 file:py-2 file:text-white"
        />
      </label>
      <label className="block">
        <span className="field-label">{t.nameOnReport}</span>
        <input name="nameOnReport" required autoComplete="off" className="field-input" />
      </label>
      <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
        <label className="block">
          <span className="field-label">{t.testName}</span>
          <input name="title" required maxLength={120} placeholder={t.testPlaceholder} className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.reportDate}</span>
          <input name="reportDate" type="date" required max={today} defaultValue={today} className="field-input" />
        </label>
      </div>
      <details className="group rounded-2xl bg-panel p-4">
        <summary className="cursor-pointer list-none text-[15.5px] font-semibold">
          <span className="mr-1 inline-block transition group-open:rotate-90">›</span> {t.resultsTitle}
        </summary>
        <p className="mb-3 mt-1 text-[13.5px] leading-relaxed text-muted">{t.resultsSub}</p>
        <ResultRows count={MAX_RESULTS_PER_REPORT} t={t} />
      </details>
      <fieldset>
        <legend className="field-label">{t.nextDue}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ["", t.noReminder],
              ["1", t.in1],
              ["3", t.in3],
              ["6", t.in6],
            ] as const
          ).map(([v, label]) => (
            <label key={v}>
              <input type="radio" name="nextDue" value={v} defaultChecked={v === ""} className="peer sr-only" />
              <span className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-line text-[14.5px] transition peer-checked:border-brand peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20">
                {label}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[13px] text-muted">{t.nextDueHint}</p>
      </fieldset>
      {state.error && <Notice tone={state.ok ? "warn" : "error"}>{state.error}</Notice>}
      {state.ok && state.info && <Notice tone="ok">✓ {state.info}</Notice>}
      <SubmitButton pending={t.sending}>{t.send}</SubmitButton>
    </form>
  );
}
