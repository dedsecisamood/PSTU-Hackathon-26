"use client";

import { useActionState } from "react";
import { addStaff, type FormState } from "@/app/actions/lab";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function AddStaffForm({ t }: { t: Dict["lab"] }) {
  const [state, action] = useActionState<FormState, FormData>(addStaff, {});
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="text-[18px] font-semibold">{t.addStaff}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">{t.name}</span>
          <input name="name" required className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.email}</span>
          <input name="email" type="email" required className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.password}</span>
          <input name="password" type="password" minLength={10} required autoComplete="new-password" className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">{t.role}</span>
          <select name="role" className="field-input" defaultValue="staff">
            <option value="staff">Counter staff</option>
            <option value="manager">Manager</option>
          </select>
        </label>
      </div>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice tone="ok">{state.info}</Notice>}
      <SubmitButton size="md" pending="…">
        {t.addStaff}
      </SubmitButton>
    </form>
  );
}
