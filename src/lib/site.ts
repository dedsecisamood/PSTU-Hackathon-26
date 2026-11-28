/**
 * Public brand and contact details.
 * TODO(before launch): fill in every value marked FILL_ME. Nothing here is invented.
 */
export const site = {
  name: "e-Report",
  team: "Team doTs",
  city: "Barishal, Bangladesh",
  url: process.env.APP_URL || "http://localhost:3000",
  /** Shown on the site footer and help page. Leave empty to hide. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "", // FILL_ME e.g. hello@yourdomain.com
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "", // FILL_ME e.g. +8801XXXXXXXXX
  /** Free plan document limit (plan §3.3: "about 20 documents"). */
  freeDocumentLimit: 20,
  /** Patients per phone number (plan §3.4). */
  maxProfilesPerPhone: 3,
  /** How long a doctor share code stays valid. */
  shareCodeMinutes: 30,
  /** How long a doctor can browse after entering the code. */
  doctorSessionMinutes: 60,
};
