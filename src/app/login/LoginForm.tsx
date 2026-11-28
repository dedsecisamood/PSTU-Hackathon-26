"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { requestLoginCode, verifyLoginCode, type LoginState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function LoginForm({ t }: { t: Dict["login"] }) {
  const [sendState, sendAction] = useActionState<LoginState, FormData>(requestLoginCode, { step: "phone" });
  const [verifyState, verifyAction] = useActionState<LoginState, FormData>(verifyLoginCode, { step: "code" });
  const [editing, setEditing] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  const onCode = sendState.step === "code" && !editing;
  const phone = sendState.phone;

  useEffect(() => {
    if (onCode) codeRef.current?.focus();
  }, [onCode, sendState]);

  if (!onCode) {
    return (
      <div className="card p-7 sm:p-9">
        <h1 className="h-display text-[28px]">{t.title}</h1>
        <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{t.sub}</p>
        <form action={(fd) => { setEditing(false); sendAction(fd); }} className="mt-7 space-y-5">
          <label className="block">
            <span className="field-label">{t.phone}</span>
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              defaultValue={phone ? "0" + phone.slice(3) : ""}
              placeholder={t.phonePlaceholder}
              className="field-input text-[20px] tracking-wide"
              autoFocus
            />
          </label>
          {sendState.error && <Notice tone="error">{sendState.error}</Notice>}
          <SubmitButton pending={t.sending}>{t.sendCode}</SubmitButton>
          <p className="text-center text-[13px] leading-relaxed text-muted">
            {t.terms} <Link className="underline" href="/terms">Terms</Link> {t.and}{" "}
            <Link className="underline" href="/privacy">Privacy Policy</Link>.
          </p>
        </form>
      </div>
    );
  }

  const shown = "0" + phone!.slice(3);
  return (
    <div className="card p-7 sm:p-9">
      <h1 className="h-display text-[28px]">{t.codeTitle}</h1>
      <p className="mt-2 text-[16px] leading-relaxed text-ink-2">
        {t.codeSub} <span className="font-semibold text-ink">{shown}</span>
      </p>
      <form action={verifyAction} className="mt-7 space-y-5">
        <input type="hidden" name="phone" value={phone} />
        <label className="block">
          <span className="field-label">{t.code}</span>
          <input
            ref={codeRef}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9০-৯ ]{6,7}"
            maxLength={7}
            required
            className="field-input text-center font-mono text-[28px] tracking-[0.5em]"
          />
        </label>
        {(verifyState.error || sendState.error) && <Notice tone="error">{verifyState.error || sendState.error}</Notice>}
        <SubmitButton pending={t.verifying}>{t.verify}</SubmitButton>
      </form>
      <div className="mt-5 flex items-center justify-between text-[15px]">
        <form action={sendAction}>
          <input type="hidden" name="phone" value={phone} />
          <input type="hidden" name="resend" value="1" />
          <button className="text-brand hover:underline">{t.resend}</button>
        </form>
        <button className="text-muted hover:text-ink" onClick={() => setEditing(true)}>
          {t.changeNumber}
        </button>
      </div>
    </div>
  );
}
