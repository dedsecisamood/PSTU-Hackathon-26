import {
  pgTable,
  uuid,
  text,
  timestamp,
  date,
  boolean,
  integer,
  jsonb,
  doublePrecision,
  index,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/pg-core";

const now = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/** A person with an e-Report ID. One phone can hold up to 3 patients. */
export const patients = pgTable(
  "patients",
  {
    id: uuid().primaryKey().defaultRandom(),
    publicId: text().notNull(), // e.g. ER-7K3M9Q, printed on the QR card
    phone: text().notNull(), // 8801XXXXXXXXX
    fullName: text().notNull(),
    dateOfBirth: date({ mode: "string" }).notNull(),
    sex: text().$type<"female" | "male" | "other">().notNull(),
    language: text().$type<"en" | "bn">().notNull().default("en"),
    autoCleanup: boolean().notNull().default(false),
    consentAt: timestamp({ withTimezone: true }).notNull(),
    createdByInstitutionId: uuid(),
    createdAt: now(),
    deletedAt: timestamp({ withTimezone: true }),
  },
  (t) => [uniqueIndex("patients_public_id").on(t.publicId), index("patients_phone").on(t.phone)],
);

export type EmergencyField = "bloodGroup" | "allergies" | "medications" | "conditions" | "contact";

export const emergencyProfiles = pgTable("emergency_profiles", {
  patientId: uuid()
    .primaryKey()
    .references(() => patients.id, { onDelete: "cascade" }),
  bloodGroup: text(),
  allergies: text(),
  medications: text(),
  conditions: text(),
  contactName: text(),
  contactPhone: text(),
  visible: jsonb()
    .$type<Record<EmergencyField, boolean>>()
    .notNull()
    .default({ bloodGroup: true, allergies: true, medications: true, conditions: true, contact: true }),
  updatedAt: now(),
});

export const qrCards = pgTable(
  "qr_cards",
  {
    id: uuid().primaryKey().defaultRandom(),
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    token: text().notNull(),
    status: text().$type<"active" | "blocked">().notNull().default("active"),
    createdAt: now(),
    blockedAt: timestamp({ withTimezone: true }),
  },
  (t) => [uniqueIndex("qr_cards_token").on(t.token), index("qr_cards_patient").on(t.patientId)],
);

export const institutions = pgTable("institutions", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  kind: text().$type<"lab" | "clinic" | "hospital">().notNull(),
  city: text().notNull(),
  address: text(),
  phone: text(),
  status: text().$type<"pilot" | "active" | "paused">().notNull().default("pilot"),
  createdAt: now(),
});

export const staff = pgTable(
  "staff",
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().references(() => institutions.id, { onDelete: "cascade" }),
    name: text().notNull(),
    email: text().notNull(),
    passwordHash: text().notNull(),
    role: text().$type<"admin" | "manager" | "staff">().notNull(),
    active: boolean().notNull().default(true),
    createdAt: now(),
  },
  (t) => [uniqueIndex("staff_email").on(t.email)],
);

/** A patient has confirmed (with an SMS code) that this lab may send them reports. */
export const institutionLinks = pgTable(
  "institution_links",
  {
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    linkedByStaffId: uuid(),
    linkedAt: now(),
  },
  (t) => [primaryKey({ columns: [t.patientId, t.institutionId] })],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid().primaryKey().defaultRandom(),
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    institutionId: uuid().references(() => institutions.id, { onDelete: "set null" }),
    uploadedByStaffId: uuid(),
    source: text().$type<"lab" | "patient">().notNull(),
    kind: text().$type<"lab_report" | "prescription" | "vaccination" | "other">().notNull(),
    title: text().notNull(),
    reportDate: date({ mode: "string" }).notNull(),
    nameOnReport: text(),
    storageKey: text().notNull(),
    mimeType: text().notNull(),
    sizeBytes: integer().notNull(),
    sha256: text().notNull(),
    keepForever: boolean().notNull().default(false),
    status: text().$type<"active" | "disputed" | "deleted">().notNull().default("active"),
    firstOpenedAt: timestamp({ withTimezone: true }),
    smsSentAt: timestamp({ withTimezone: true }),
    createdAt: now(),
    deletedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index("documents_patient").on(t.patientId, t.status),
    index("documents_institution").on(t.institutionId, t.createdAt),
  ],
);

export const otpCodes = pgTable(
  "otp_codes",
  {
    id: uuid().primaryKey().defaultRandom(),
    phone: text().notNull(),
    purpose: text().$type<"login" | "lab_link" | "doctor">().notNull(),
    codeHash: text().notNull(),
    attempts: integer().notNull().default(0),
    meta: jsonb().$type<Record<string, string>>(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    consumedAt: timestamp({ withTimezone: true }),
    createdAt: now(),
  },
  (t) => [index("otp_lookup").on(t.phone, t.purpose, t.createdAt)],
);

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text().primaryKey(),
    kind: text().$type<"patient" | "staff" | "doctor">().notNull(),
    phone: text(),
    staffId: uuid(),
    grantId: uuid(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: now(),
  },
  (t) => [index("sessions_expiry").on(t.expiresAt)],
);

/** A one-time code the patient gives a doctor. Opens the full history for a short time. */
export const shareGrants = pgTable(
  "share_grants",
  {
    id: uuid().primaryKey().defaultRandom(),
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    codeHash: text().notNull(),
    via: text().$type<"app" | "sms">().notNull(),
    attempts: integer().notNull().default(0),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    usedAt: timestamp({ withTimezone: true }),
    viewerLabel: text(),
    revokedAt: timestamp({ withTimezone: true }),
    createdAt: now(),
  },
  (t) => [index("share_grants_code").on(t.codeHash)],
);

export const accessLogs = pgTable(
  "access_logs",
  {
    id: uuid().primaryKey().defaultRandom(),
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    actor: text().$type<"emergency" | "doctor" | "lab" | "patient" | "link">().notNull(),
    actorLabel: text(),
    action: text()
      .$type<
        | "view_emergency"
        | "view_history"
        | "view_document"
        | "upload"
        | "link"
        | "card_blocked"
        | "card_issued"
        | "share_created"
        | "share_revoked"
        | "marked_not_mine"
        | "view_shared_link"
        | "link_created"
        | "link_revoked"
      >()
      .notNull(),
    documentId: uuid(),
    ipHash: text(),
    userAgent: text(),
    createdAt: now(),
  },
  (t) => [index("access_logs_patient").on(t.patientId, t.createdAt)],
);

export const smsLog = pgTable("sms_log", {
  id: uuid().primaryKey().defaultRandom(),
  phone: text().notNull(),
  template: text().notNull(),
  segments: integer().notNull(),
  status: text().$type<"sent" | "failed">().notNull(),
  providerRef: text(),
  error: text(),
  createdAt: now(),
});

export const leads = pgTable("leads", {
  id: uuid().primaryKey().defaultRandom(),
  institutionName: text().notNull(),
  kind: text().notNull(),
  contactName: text().notNull(),
  phone: text().notNull(),
  city: text().notNull(),
  reportsPerDay: text(),
  message: text(),
  status: text().$type<"new" | "contacted" | "signed" | "declined">().notNull().default("new"),
  createdAt: now(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text().primaryKey(),
  count: integer().notNull(),
  windowStart: timestamp({ withTimezone: true }).notNull(),
});

/** A test result value typed by the lab (or patient) so it can be shown as a trend. */
export const results = pgTable(
  "results",
  {
    id: uuid().primaryKey().defaultRandom(),
    documentId: uuid()
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    analyte: text().notNull(), // key from src/lib/analytes.ts, or "other:<name>"
    label: text().notNull(),
    value: doublePrecision().notNull(),
    unit: text().notNull(),
    refLow: doublePrecision(),
    refHigh: doublePrecision(),
    takenOn: date({ mode: "string" }).notNull(),
    enteredBy: text().$type<"lab" | "patient">().notNull(),
    createdAt: now(),
  },
  (t) => [index("results_patient").on(t.patientId, t.analyte, t.takenOn), index("results_document").on(t.documentId)],
);

/** "Your next test is due" SMS reminders. The SMS never names the test. */
export const reminders = pgTable(
  "reminders",
  {
    id: uuid().primaryKey().defaultRandom(),
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    title: text().notNull(),
    dueOn: date({ mode: "string" }).notNull(),
    createdBy: text().$type<"lab" | "patient">().notNull(),
    institutionId: uuid().references(() => institutions.id, { onDelete: "set null" }),
    status: text().$type<"scheduled" | "sent" | "cancelled" | "failed">().notNull().default("scheduled"),
    sentAt: timestamp({ withTimezone: true }),
    createdAt: now(),
  },
  (t) => [index("reminders_due").on(t.status, t.dueOn), index("reminders_patient").on(t.patientId)],
);

/** A link that shows one report, for a limited time, to whoever the patient sends it to. */
export const shareLinks = pgTable(
  "share_links",
  {
    id: uuid().primaryKey().defaultRandom(),
    documentId: uuid()
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    patientId: uuid()
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    tokenHash: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    revokedAt: timestamp({ withTimezone: true }),
    views: integer().notNull().default(0),
    createdAt: now(),
  },
  (t) => [uniqueIndex("share_links_token").on(t.tokenHash), index("share_links_document").on(t.documentId)],
);
