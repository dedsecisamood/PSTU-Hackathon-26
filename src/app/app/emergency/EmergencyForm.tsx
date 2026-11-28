"use client";

import { useActionState } from "react";
import { saveEmergency, type SaveState } from "@/app/actions/patient";
import { SubmitButton } from "@/components/forms";
import { Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";
import type { EmergencyField } from "@/db/schema";

type Initial = {
  bloodGroup: string;
  allergies: string;
  medications: string;
  conditions: string;
  contactName: string;
  contactPhone: string;
  visible: Record<EmergencyField, boolean>;
};

const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function Toggle({ name, checked, label }: { name: string; checked: boolean; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-muted">
      {label}
      <input type="checkbox" name={name} defaultChecked={checked} className="peer sr-only" />
      <span className="relative h-[26px] w-[44px] rounded-full bg-[#e9e9eb] transition after:absolute after:left-[2px] after:top-[2px] after:size-[22px] after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-ok peer-checked:after:translate-x-[18px] peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20" />
    </label>
  );
}

function Row({ label, show, children, t }: { label: string; show: [string, boolean]; children: React.ReactNode; t: Dict["app"]["emergency"] }) {
  return (
    <div className="p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-[15px] font-semibold">{label}</span>
        <Toggle name={show[0]} checked={show[1]} label={t.show} />
      </div>
      {children}
    </div>
  );
}

export function EmergencyForm({ t, initial }: { t: Dict["app"]["emergency"]; initial: Initial }) {
  const [state, action] = useActionState<SaveState, FormData>(saveEmergency, {});
  const v = initial.visible;
  return (
    <form action={action} className="space-y-5">
      <div className="card divide-y divide-hair">
        <Row label={t.bloodGroup} show={["show_bloodGroup", v.bloodGroup]} t={t}>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
            {BLOOD.map((b) => (
              <label key={b}>
                <input type="radio" name="bloodGroup" value={b} defaultChecked={initial.bloodGroup === b} className="peer sr-only" />
                <span className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-line text-[16px] font-semibold transition peer-checked:border-heart peer-checked:bg-heart-50 peer-checked:text-heart peer-focus-visible:ring-4 peer-focus-visible:ring-heart/20">
                  {b}
                </span>
              </label>
            ))}
            <label className="col-span-2 sm:col-span-1">
              <input type="radio" name="bloodGroup" value="" defaultChecked={!initial.bloodGroup} className="peer sr-only" />
              <span className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-line px-2 text-[13px] text-muted transition peer-checked:border-ink-2 peer-checked:text-ink">
                {t.unknown}
              </span>
            </label>
          </div>
        </Row>
        <Row label={t.allergies} show={["show_allergies", v.allergies]} t={t}>
          <textarea name="allergies" rows={2} maxLength={300} defaultValue={initial.allergies} placeholder={t.allergiesPlaceholder} className="field-input resize-none" />
        </Row>
        <Row label={t.medications} show={["show_medications", v.medications]} t={t}>
          <textarea name="medications" rows={2} maxLength={300} defaultValue={initial.medications} placeholder={t.medicationsPlaceholder} className="field-input resize-none" />
        </Row>
        <Row label={t.conditions} show={["show_conditions", v.conditions]} t={t}>
          <textarea name="conditions" rows={2} maxLength={300} defaultValue={initial.conditions} placeholder={t.conditionsPlaceholder} className="field-input resize-none" />
        </Row>
        <Row label={t.contact} show={["show_contact", v.contact]} t={t}>
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="contactName" maxLength={80} defaultValue={initial.contactName} placeholder={t.contactName} aria-label={t.contactName} className="field-input" />
            <input name="contactPhone" type="tel" inputMode="tel" defaultValue={initial.contactPhone} placeholder="01XXXXXXXXX" aria-label={t.contactPhone} className="field-input" />
          </div>
        </Row>
      </div>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && <Notice tone="ok">{t.saved}</Notice>}
      <SubmitButton pending={t.saving}>{t.save}</SubmitButton>
    </form>
  );
}
