"use client";

import { useRef } from "react";
import { ANALYTES } from "@/lib/analytes";

export type ResultLabels = {
  test: string;
  chooseTest: string;
  other: string;
  otherName: string;
  value: string;
  unit: string;
  rangeLow: string;
  rangeHigh: string;
};

/** Uncontrolled on purpose, so a plain form.reset() clears every row. */
function Row({ i, t }: { i: number; t: ResultLabels }) {
  const unitRef = useRef<HTMLInputElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);
  const small = "field-input !px-3 !py-2.5 !text-[16px]";
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.6fr_0.9fr_0.8fr_0.8fr_0.8fr]">
      <div className="col-span-2 sm:col-span-1">
        <select
          name={`r${i}_analyte`}
          defaultValue=""
          aria-label={t.test}
          onChange={(e) => {
            const a = ANALYTES.find((x) => x.key === e.target.value);
            if (unitRef.current) unitRef.current.value = a ? a.unit : "";
            if (otherRef.current) otherRef.current.hidden = e.target.value !== "other";
          }}
          className={small}
        >
          <option value="">{t.chooseTest}</option>
          {ANALYTES.map((a) => (
            <option key={a.key} value={a.key}>
              {a.label}
            </option>
          ))}
          <option value="other">{t.other}</option>
        </select>
        <input ref={otherRef} hidden name={`r${i}_other`} maxLength={60} placeholder={t.otherName} aria-label={t.otherName} className={`${small} mt-2`} />
      </div>
      <input name={`r${i}_value`} inputMode="decimal" placeholder={t.value} aria-label={t.value} className={small} />
      <input ref={unitRef} name={`r${i}_unit`} maxLength={16} placeholder={t.unit} aria-label={t.unit} className={small} />
      <input name={`r${i}_low`} inputMode="decimal" placeholder={t.rangeLow} aria-label={t.rangeLow} className={small} />
      <input name={`r${i}_high`} inputMode="decimal" placeholder={t.rangeHigh} aria-label={t.rangeHigh} className={small} />
    </div>
  );
}

export function ResultRows({ count, t }: { count: number; t: ResultLabels }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }, (_, i) => (
        <Row key={i} i={i} t={t} />
      ))}
    </div>
  );
}
