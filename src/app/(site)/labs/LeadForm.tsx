"use client";

import { useActionState } from "react";
import { submitLead, type AdminState } from "@/app/actions/admin";
import { SubmitButton } from "@/components/forms";
import { Icon, Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function LeadForm({ t }: { t: Dict["labs"]["form"] }) {
  const [state, action] = useActionState<AdminState, FormData>(submitLead, {});
  if (state.info) {
    return (
      <div className="card flex flex-col items-center justify-center p-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-ok-50 text-ok">
          <Icon name="check" className="size-7" />
        </span>
        <p className="mt-5 text-[19px] font-semibold">{state.info}</p>
      </div>
    );
  }
  return (
    <form action={action} className="card space-y-5 p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-[1.5fr_1fr]">
        <label className="block">
          <span className="field-label">{t.institutionName}</span>
          <input name="institutionName" required maxLength={120} className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.kind}</span>
          <select name="kind" className="field-input" defaultValue="lab">
            <option value="lab">{t.kinds.lab}</option>
            <option value="clinic">{t.kinds.clinic}</option>
            <option value="hospital">{t.kinds.hospital}</option>
          </select>
        </label>
        <label className="block">
          <span className="field-label">{t.contactName}</span>
          <input name="contactName" required maxLength={80} autoComplete="name" className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.phone}</span>
          <input name="phone" type="tel" required autoComplete="tel" placeholder="01XXXXXXXXX" className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.city}</span>
          <input name="city" required maxLength={60} defaultValue="Barishal" className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.reportsPerDay}</span>
          <input name="reportsPerDay" inputMode="numeric" maxLength={20} className="field-input" />
        </label>
      </div>
      <label className="block">
        <span className="field-label">{t.message}</span>
        <textarea name="message" rows={3} maxLength={1000} className="field-input resize-none" />
      </label>
      {/* Honeypot: real people never see or fill this. */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending={t.sending}>{t.submit}</SubmitButton>
    </form>
  );
}
