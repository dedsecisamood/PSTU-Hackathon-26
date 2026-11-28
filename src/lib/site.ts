/**
 * Public brand and contact details.
 * TODO(before launch): fill in every value marked FILL_ME. Nothing here is invented.
 */
export const site = {
  name: "e-Report",
  city: "Barishal, Bangladesh",
  url: process.env.APP_URL || "http://localhost:3000",
  /** Shown on the site footer and help page. Leave empty to hide. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "", // FILL_ME e.g. hello@yourdomain.com
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "", // FILL_ME e.g. +8801XXXXXXXXX
  /** Documents included in the free plan. */
  freeDocumentLimit: 20,
  /** People who can share one phone number. */
  maxProfilesPerPhone: 3,
  /** How long a doctor share code stays valid. */
  shareCodeMinutes: 30,
  /** How long a doctor can browse after entering the code. */
  doctorSessionMinutes: 60,
};
