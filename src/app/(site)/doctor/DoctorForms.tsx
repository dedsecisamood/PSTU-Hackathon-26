"use client";

import { useActionState } from "react";
import { openWithCode, sendCodeToPatient, type DoctorState } from "@/app/actions/doctor";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function DoctorForms({ t }: { t: Dict["doctor"] }) {
  const [open, openAction] = useActionState<DoctorState, FormData>(openWithCode, {});
  const [sms, smsAction] = useActionState<DoctorState, FormData>(sendCodeToPatient, {});
  return (
    <>
      <form action={openAction} className="card mt-8 space-y-5 p-6 sm:p-8">
        <label className="block">
          <span className="field-label">{t.code}</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            required
            placeholder="123 456"
            className="field-input text-center font-mono text-[28px] tracking-[0.4em]"
          />
        </label>
        <label className="block">
          <span className="field-label">{t.yourName}</span>
          <input name="viewerLabel" maxLength={80} placeholder={t.yourNamePlaceholder} className="field-input" />
        </label>
        {open.error && <Notice tone="error">{open.error}</Notice>}
        <SubmitButton pending={t.opening}>{t.open}</SubmitButton>
      </form>

      <form action={smsAction} className="mt-6 space-y-4 rounded-[var(--radius-card)] border border-line p-6 sm:p-8">
        <div>
          <h2 className="text-[18px] font-semibold">{t.noCodeTitle}</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{t.noCodeBody}</p>
        </div>
        <label className="block">
          <span className="field-label">{t.publicId}</span>
          <input name="publicId" required autoCapitalize="characters" placeholder="ER-XXXXXX" className="field-input font-mono uppercase tracking-wider" />
        </label>
        {sms.error && <Notice tone="error">{sms.error}</Notice>}
        {sms.info && <Notice tone="ok">{sms.info}</Notice>}
        <SubmitButton variant="secondary" pending="…">
          {t.sendCode}
        </SubmitButton>
      </form>
    </>
  );
}
