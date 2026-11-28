/**
 * Tests that people repeat over time, so a trend is useful. Names follow how
 * Bangladeshi lab reports print them. Units are defaults the lab can change.
 * We never ship reference ranges: each lab enters its own, from its own report.
 */
export const ANALYTES = [
  { key: "hba1c", label: "HbA1c", unit: "%" },
  { key: "fbs", label: "Fasting blood sugar", unit: "mmol/L" },
  { key: "rbs", label: "Random blood sugar", unit: "mmol/L" },
  { key: "2habf", label: "Blood sugar 2 hrs after breakfast", unit: "mmol/L" },
  { key: "creatinine", label: "Serum creatinine", unit: "mg/dL" },
  { key: "cholesterol", label: "Total cholesterol", unit: "mg/dL" },
  { key: "ldl", label: "LDL cholesterol", unit: "mg/dL" },
  { key: "hdl", label: "HDL cholesterol", unit: "mg/dL" },
  { key: "tg", label: "Triglycerides", unit: "mg/dL" },
  { key: "hb", label: "Haemoglobin", unit: "g/dL" },
  { key: "tsh", label: "TSH", unit: "mIU/L" },
  { key: "uric", label: "Uric acid", unit: "mg/dL" },
  { key: "alt", label: "ALT (SGPT)", unit: "U/L" },
] as const;

export const MAX_RESULTS_PER_REPORT = 3;

export function analyteByKey(key: string) {
  return ANALYTES.find((a) => a.key === key);
}

const BN = "০১২৩৪৫৬৭৮৯";
/** Parses "7.2", "৭.২" or "7,2". Returns null for empty or invalid input. */
export function parseNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw)
    .trim()
    .replace(/[০-৯]/g, (d) => String(BN.indexOf(d)))
    .replace(",", ".");
  if (!s) return null;
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && Math.abs(n) < 1_000_000 ? n : null;
}

export type ResultInput = {
  analyte: string;
  label: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
};

/**
 * Reads result rows named r0_analyte, r0_value, r0_unit, r0_low, r0_high, r0_other …
 * Rows with no value are skipped. Returns an error key if a filled row is invalid.
 */
export function readResultRows(fd: FormData): { rows: ResultInput[]; error?: "invalid" } {
  const rows: ResultInput[] = [];
  for (let i = 0; i < MAX_RESULTS_PER_REPORT; i++) {
    const rawValue = fd.get(`r${i}_value`);
    if (rawValue === null || String(rawValue).trim() === "") continue;
    const key = String(fd.get(`r${i}_analyte`) || "");
    const value = parseNumber(rawValue);
    const known = analyteByKey(key);
    const otherName = String(fd.get(`r${i}_other`) || "").trim().slice(0, 60);
    const unit = String(fd.get(`r${i}_unit`) || known?.unit || "").trim().slice(0, 16);
    const refLow = parseNumber(fd.get(`r${i}_low`));
    const refHigh = parseNumber(fd.get(`r${i}_high`));
    if (value === null || !unit) return { rows, error: "invalid" };
    if (!known && !(key === "other" && otherName.length >= 2)) return { rows, error: "invalid" };
    if (refLow !== null && refHigh !== null && refLow > refHigh) return { rows, error: "invalid" };
    rows.push({
      analyte: known ? known.key : `other:${otherName.toLowerCase()}`,
      label: known ? known.label : otherName,
      value,
      unit,
      refLow,
      refHigh,
    });
  }
  return { rows };
}
