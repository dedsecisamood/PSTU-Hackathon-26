/**
 * Bangladesh mobile numbers. Accepts 01XXXXXXXXX, +8801XXXXXXXXX, 8801XXXXXXXXX,
 * with spaces or dashes, and Bangla digits. Returns 8801XXXXXXXXX or null.
 */
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function toLatinDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

export function normalizePhone(input: string): string | null {
  const digits = toLatinDigits(input).replace(/[^\d]/g, "");
  let local: string;
  if (digits.startsWith("880")) local = "0" + digits.slice(3);
  else if (digits.startsWith("0")) local = digits;
  else if (digits.length === 10 && digits.startsWith("1")) local = "0" + digits;
  else return null;
  if (!/^01[3-9]\d{8}$/.test(local)) return null;
  return "88" + local;
}

/** 8801712345678 → 01712-345678 */
export function formatPhone(p: string): string {
  const local = p.startsWith("88") ? p.slice(2) : p;
  return `${local.slice(0, 5)}-${local.slice(5)}`;
}

/** 8801712345678 → 017••••5678 */
export function maskPhone(p: string): string {
  const local = p.startsWith("88") ? p.slice(2) : p;
  return `${local.slice(0, 3)}••••${local.slice(-4)}`;
}
