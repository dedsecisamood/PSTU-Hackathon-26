"use client";

import { useActionState } from "react";
import { createPatientAtCounter, type FormState } from "@/app/actions/lab";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function NewPatientForm({ t, phone }: { t: Dict; phone: string }) {
  const [state, action] = useActionState<FormState, FormData>(createPatientAtCounter, {});
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="mt-6 space-y-5">
      <label className="block">
        <span className="field-label">{t.login.phone}</span>
        <input name="phone" type="tel" required defaultValue={phone} placeholder="01XXXXXXXXX" className="field-input" />
      </label>
      <label className="block">
        <span className="field-label">{t.login.fullName}</span>
        <input name="fullName" required minLength={2} maxLength={80} className="field-input" />
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">{t.login.dob}</span>
          <input name="dateOfBirth" type="date" required max={today} min="1900-01-01" className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.login.sex}</span>
          <select name="sex" required defaultValue="" className="field-input">
            <option value="" disabled>
              —
            </option>
            <option value="female">{t.login.sexes.female}</option>
            <option value="male">{t.login.sexes.male}</option>
            <option value="other">{t.login.sexes.other}</option>
          </select>
        </label>
      </div>
      <fieldset>
        <legend className="field-label">SMS</legend>
        <div className="flex gap-2">
          {[
            ["bn", "বাংলা"],
            ["en", "English"],
          ].map(([v, label]) => (
            <label key={v} className="flex-1">
              <input type="radio" name="language" value={v} defaultChecked={v === "bn"} className="peer sr-only" />
              <span className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-line text-[15px] peer-checked:border-brand peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-600">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex gap-3 rounded-2xl bg-panel p-4 text-[14.5px] leading-relaxed text-ink-2">
        <input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-[var(--color-brand)]" />
        {t.lab.consent}
      </label>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="…">{t.lab.create}</SubmitButton>
    </form>
  );
}
