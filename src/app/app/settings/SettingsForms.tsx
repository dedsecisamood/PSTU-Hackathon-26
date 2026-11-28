"use client";

import { useActionState } from "react";
import { deleteProfile, saveSettings, type SaveState } from "@/app/actions/patient";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

export function SettingsForms({ t, autoCleanup, name }: { t: Dict["app"]["settings"]; autoCleanup: boolean; name: string }) {
  const [saved, save] = useActionState<SaveState, FormData>(saveSettings, {});
  const [del, remove] = useActionState<SaveState, FormData>(deleteProfile, {});
  return (
    <>
      <form action={save} className="card space-y-4 p-5">
        <label className="flex cursor-pointer items-start gap-4">
          <span className="flex-1">
            <span className="block text-[16px] font-semibold">{t.autoCleanup}</span>
            <span className="mt-1 block text-[14.5px] leading-relaxed text-ink-2">{t.autoCleanupBody}</span>
          </span>
          <input type="checkbox" name="autoCleanup" defaultChecked={autoCleanup} className="peer sr-only" />
          <span className="relative mt-1 h-[31px] w-[51px] shrink-0 rounded-full bg-[#e9e9eb] transition after:absolute after:left-[2px] after:top-[2px] after:size-[27px] after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-ok peer-checked:after:translate-x-[20px]" />
        </label>
        {saved.saved && <Notice tone="ok">{t.saved}</Notice>}
        <SubmitButton size="md" variant="secondary" pending="…">
          {t.save}
        </SubmitButton>
      </form>

      <form action={remove} className="card space-y-4 border border-heart/20 p-5">
        <div>
          <h2 className="text-[16px] font-semibold text-heart">{t.deleteTitle}</h2>
          <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">{name}.</span> {t.deleteBody}
          </p>
        </div>
        <label className="block">
          <span className="field-label">{t.deleteConfirmLabel}</span>
          <input name="confirm" autoComplete="off" className="field-input" required />
        </label>
        {del.error && <Notice tone="error">{del.error}</Notice>}
        <SubmitButton size="md" variant="danger" pending="…">
          {t.deleteButton}
        </SubmitButton>
      </form>
    </>
  );
}
