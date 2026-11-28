"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { addOwnResult, createShareLink, type FeatureState } from "@/app/actions/features";
import { SubmitButton } from "@/components/forms";
import { ResultRows } from "@/components/ResultRows";
import { Icon, Notice, buttonClass } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function ShareLinkForm({ documentId, t }: { documentId: string; t: Dict["app"]["viewer"] }) {
  const [state, action] = useActionState<FeatureState, FormData>(createShareLink, {});
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(
    () => () => {},
    () => "share" in navigator,
    () => false,
  );

  return (
    <div className="mt-4 space-y-3">
      <form action={action} className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="documentId" value={documentId} />
        <div className="grid flex-1 grid-cols-2 gap-2">
          {(
            [
              ["1", t.for1],
              ["7", t.for7],
            ] as const
          ).map(([v, label]) => (
            <label key={v}>
              <input type="radio" name="days" value={v} defaultChecked={v === "1"} className="peer sr-only" />
              <span className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-line text-[14.5px] transition peer-checked:border-brand peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20">
                {label}
              </span>
            </label>
          ))}
        </div>
        <SubmitButton size="md" pending="…" className="sm:w-auto">
          {t.makeLink}
        </SubmitButton>
      </form>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.url && (
        <div className="rounded-2xl bg-brand-50 p-3">
          <p className="break-all font-mono text-[13px] text-brand-600">{state.url}</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className={buttonClass("secondary", "md", "!h-10 flex-1 !bg-white")}
              onClick={async () => {
                await navigator.clipboard.writeText(state.url!);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              <Icon name={copied ? "check" : "copy"} className="size-4" /> {copied ? t.copied : t.copy}
            </button>
            {canShare && (
              <button
                type="button"
                className={buttonClass("primary", "md", "!h-10 flex-1")}
                onClick={() => navigator.share({ url: state.url! }).catch(() => {})}
              >
                <Icon name="share" className="size-4" /> {t.shareBtn}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AddResultForm({
  documentId,
  labels,
  t,
}: {
  documentId: string;
  labels: Dict["lab"];
  t: Dict["app"]["viewer"];
}) {
  const [state, action] = useActionState<FeatureState, FormData>(addOwnResult, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="mt-3 space-y-3">
      <input type="hidden" name="documentId" value={documentId} />
      <ResultRows count={1} t={labels} />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice tone="ok">{t.saved}</Notice>}
      <SubmitButton variant="secondary" size="md" pending="…" className="w-full">
        {t.addResult}
      </SubmitButton>
    </form>
  );
}
