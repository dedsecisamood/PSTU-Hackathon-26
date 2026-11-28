"use client";

import { useActionState } from "react";
import { createInstitution, type AdminState } from "@/app/actions/admin";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";

export function NewInstitutionForm() {
  const [state, action] = useActionState<AdminState, FormData>(createInstitution, {});
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="text-[18px] font-semibold">Add a lab or clinic</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block sm:col-span-2">
          <span className="field-label">Name</span>
          <input name="name" required className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">Type</span>
          <select name="kind" className="field-input">
            <option value="lab">Diagnostic lab</option>
            <option value="clinic">Clinic</option>
            <option value="hospital">Hospital</option>
          </select>
        </label>
        <label className="block">
          <span className="field-label">City</span>
          <input name="city" required defaultValue="Barishal" className="field-input" />
        </label>
        <label className="block sm:col-span-2">
          <span className="field-label">Address (optional)</span>
          <input name="address" className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">Manager name</span>
          <input name="managerName" required className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">Manager email</span>
          <input name="managerEmail" type="email" required className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">Temporary password</span>
          <input name="managerPassword" type="text" minLength={10} required autoComplete="off" className="field-input" />
        </label>
      </div>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.info && <Notice tone="ok">{state.info}</Notice>}
      <SubmitButton size="md" pending="…" className="w-full sm:w-auto">
        Create
      </SubmitButton>
    </form>
  );
}
