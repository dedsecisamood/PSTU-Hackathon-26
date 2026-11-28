"use client";

import { useActionState } from "react";
import { labSignIn, type FormState } from "@/app/actions/lab";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function LabLoginForm({ t }: { t: Dict["lab"] }) {
  const [state, action] = useActionState<FormState, FormData>(labSignIn, {});
  return (
    <form action={action} className="mt-7 space-y-5">
      <label className="block">
        <span className="field-label">{t.email}</span>
        <input name="email" type="email" autoComplete="username" required className="field-input" autoFocus />
      </label>
      <label className="block">
        <span className="field-label">{t.password}</span>
        <input name="password" type="password" autoComplete="current-password" required className="field-input" />
      </label>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending={t.signingIn}>{t.signIn}</SubmitButton>
    </form>
  );
}
