/**
 * Name check before a lab upload (plan §3.4: "the name on the report must match
 * the name on the account, or the upload stops").
 *
 * We ignore case, punctuation, extra spaces and common honorifics
 * (Md., Mohammad, Mst., Mrs., Dr. …) because labs write these inconsistently.
 * Everything else must match exactly. A near-miss is still a stop: a wrong
 * report reaching the wrong person is the worst thing that can happen here.
 */
const HONORIFICS = new Set([
  "md",
  "mohammad",
  "mohammed",
  "muhammad",
  "mohd",
  "mst",
  "most",
  "mosammat",
  "mosammot",
  "mrs",
  "mr",
  "ms",
  "miss",
  "dr",
  "sk",
  "sheikh",
  "baby",
  "late",
]);

export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[.,'’\-_()]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !HONORIFICS.has(w))
    .join(" ");
}

export function namesMatch(a: string, b: string): boolean {
  const ka = nameKey(a);
  const kb = nameKey(b);
  return ka.length > 0 && ka === kb;
}

export function firstName(full: string): string {
  const parts = full.trim().split(/\s+/);
  const firstReal = parts.find((p) => !HONORIFICS.has(p.toLowerCase().replace(/\./g, "")));
  return firstReal || parts[0] || full;
}

export function ageFrom(dob: string, today = new Date()): number {
  const d = new Date(dob + "T00:00:00");
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return age;
}
