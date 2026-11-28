"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addReminder, type FeatureState } from "@/app/actions/features";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function ReminderForm({ t, tomorrow }: { t: Dict["app"]["reminders"]; tomorrow: string }) {
  const [state, action] = useActionState<FeatureState, FormData>(addReminder, {});
  const [when, setWhen] = useState("3");
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  const options: [string, string][] = [
    ["1", t.in1],
    ["3", t.in3],
    ["6", t.in6],
    ["date", t.onDate],
  ];
  return (
    <form ref={form} action={action} className="card space-y-4 p-5">
      <h2 className="text-[17px] font-semibold">{t.add}</h2>
      <label className="block">
        <span className="field-label">{t.what}</span>
        <input name="title" required minLength={2} maxLength={80} placeholder={t.whatPlaceholder} className="field-input" />
      </label>
      <fieldset>
        <legend className="field-label">{t.when}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {options.map(([v, label]) => (
            <label key={v}>
              <input
                type="radio"
                name="when"
                value={v}
                checked={when === v}
                onChange={() => setWhen(v)}
                className="peer sr-only"
              />
              <span className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-line text-[14.5px] transition peer-checked:border-brand peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {when === "date" && (
        <label className="block">
          <span className="field-label">{t.date}</span>
          <input name="dueOn" type="date" required min={tomorrow} className="field-input" />
        </label>
      )}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton size="md" pending={t.saving} className="w-full">
        {t.save}
      </SubmitButton>
    </form>
  );
}
