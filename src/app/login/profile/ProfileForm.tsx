"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProfile, type ProfileState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function ProfileForm({ t, required }: { t: Dict["login"]; required: string }) {
  const [state, action] = useActionState<ProfileState, FormData>(createProfile, {});
  const f = state.fields ?? {};
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="mt-7 space-y-5" noValidate={false}>
      <label className="block">
        <span className="field-label">{t.fullName}</span>
        <input
          name="fullName"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          defaultValue={f.fullName}
          placeholder={t.fullNamePlaceholder}
          className="field-input"
          title={required}
        />
      </label>
      <label className="block">
        <span className="field-label">{t.dob}</span>
        <input name="dateOfBirth" type="date" required max={today} min="1900-01-01" defaultValue={f.dateOfBirth} className="field-input" />
      </label>
      <fieldset>
        <legend className="field-label">{t.sex}</legend>
        <div className="grid grid-cols-3 gap-2">
          {(["female", "male", "other"] as const).map((s) => (
            <label key={s} className="relative">
              <input type="radio" name="sex" value={s} required defaultChecked={f.sex === s} className="peer sr-only" />
              <span className="flex h-12 cursor-pointer items-center justify-center rounded-xl border border-line text-[16px] transition peer-checked:border-brand peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20">
                {t.sexes[s]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex gap-3 rounded-2xl bg-panel p-4 text-[14.5px] leading-relaxed text-ink-2">
        <input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-[var(--color-brand)]" />
        <span>
          {t.consent}{" "}
          <Link href="/privacy" target="_blank" className="text-brand underline">
            Privacy Policy
          </Link>
        </span>
      </label>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending={t.creating}>{t.create}</SubmitButton>
    </form>
  );
}
