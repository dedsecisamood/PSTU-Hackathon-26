const BN = "০১২৩৪৫৬৭৮৯";

export function bnDigits(s: string) {
  return s.replace(/\d/g, (d) => BN[Number(d)]);
}

export function formatDate(d: string | Date, lang: "en" | "bn", opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  const date = typeof d === "string" ? new Date(d.length === 10 ? d + "T00:00:00" : d) : d;
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", ...opts }).format(date);
}

export function formatDateTime(d: Date, lang: "en" | "bn") {
  return formatDate(d, lang, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function formatTime(d: Date, lang: "en" | "bn") {
  return formatDate(d, lang, { hour: "numeric", minute: "2-digit" });
}

export function num(n: number, lang: "en" | "bn") {
  return lang === "bn" ? bnDigits(String(n)) : String(n);
}
