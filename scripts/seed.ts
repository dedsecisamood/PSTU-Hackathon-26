/**
 * Seed data.
 *   npm run seed:admin   → creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD
 *   npm run seed:demo    → adds a demo lab, staff and a patient with DUMMY reports
 *                          (local development only; never run against real data)
 */
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import { hashPassword } from "../src/lib/crypto";
import { createPatient } from "../src/lib/records";
import { saveFile } from "../src/lib/storage";

/** A tiny but valid one-page PDF, clearly marked as dummy data. */
function dummyPdf(lines: string[]): Buffer {
  const esc = (s: string) => s.replace(/[\\()]/g, (c) => "\\" + c);
  const text = lines.map((l, i) => `BT /F1 ${i === 0 ? 18 : 12} Tf 56 ${770 - i * 26} Td (${esc(l)}) Tj ET`).join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out);
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in .env first.");
  }
  const db = await getDb();
  const [existing] = await db.select().from(schema.staff).where(eq(schema.staff.email, email)).limit(1);
  if (existing) {
    await db.update(schema.staff).set({ passwordHash: hashPassword(password), role: "admin", active: true }).where(eq(schema.staff.id, existing.id));
    console.log(`Updated admin ${email}`);
  } else {
    await db.insert(schema.staff).values({ name: "Admin", email, passwordHash: hashPassword(password), role: "admin" });
    console.log(`Created admin ${email}`);
  }
}

async function seedDemo() {
  const db = await getDb();
  const [found] = await db.select().from(schema.staff).where(eq(schema.staff.email, "manager@demo.lab")).limit(1);
  if (found) {
    console.log("Demo data already exists.");
    return;
  }
  const [lab] = await db
    .insert(schema.institutions)
    .values({ name: "Demo Diagnostic Centre", kind: "lab", city: "Barishal", address: "Demo address" })
    .returning();
  await db.insert(schema.staff).values([
    { institutionId: lab.id, name: "Demo Manager", email: "manager@demo.lab", passwordHash: hashPassword("demo-password-1"), role: "manager" },
    { institutionId: lab.id, name: "Demo Counter", email: "counter@demo.lab", passwordHash: hashPassword("demo-password-2"), role: "staff" },
  ]);

  const patient = await createPatient({
    phone: "8801700000001",
    fullName: "Ayesha Rahman",
    dateOfBirth: "1968-04-12",
    sex: "female",
    language: "en",
    createdByInstitutionId: lab.id,
  });
  await db.insert(schema.institutionLinks).values({ patientId: patient.id, institutionId: lab.id });
  await db
    .update(schema.emergencyProfiles)
    .set({
      bloodGroup: "B+",
      allergies: "Penicillin",
      medications: "Metformin 500 mg, twice a day",
      conditions: "Type 2 diabetes",
      contactName: "Karim Rahman (son)",
      contactPhone: "8801700000002",
    })
    .where(eq(schema.emergencyProfiles.patientId, patient.id));

  // Dummy values only, so the Test trends screen has something to draw.
  const reports = [
    { title: "HbA1c", date: "2026-03-10", result: { analyte: "hba1c", label: "HbA1c", value: 8.6, unit: "%", refLow: 4, refHigh: 5.6 } },
    { title: "HbA1c", date: "2026-06-14", result: { analyte: "hba1c", label: "HbA1c", value: 8.1, unit: "%", refLow: 4, refHigh: 5.6 } },
    { title: "HbA1c", date: "2026-09-12", result: { analyte: "hba1c", label: "HbA1c", value: 7.4, unit: "%", refLow: 4, refHigh: 5.6 } },
    { title: "Complete Blood Count", date: "2026-11-20", result: { analyte: "hb", label: "Haemoglobin", value: 11.8, unit: "g/dL", refLow: 12, refHigh: 15.5 } },
  ];
  for (const r of reports) {
    const pdf = dummyPdf([
      "DUMMY DATA - NOT A REAL REPORT",
      "Demo Diagnostic Centre, Barishal",
      `Patient: Ayesha Rahman`,
      `Test: ${r.title}`,
      `Date: ${r.date}`,
      "This file exists only to demonstrate e-Report.",
    ]);
    const stored = await saveFile(pdf);
    const [doc] = await db.insert(schema.documents).values({
      patientId: patient.id,
      institutionId: lab.id,
      source: "lab",
      kind: "lab_report",
      title: r.title,
      reportDate: r.date,
      nameOnReport: "Ayesha Rahman",
      storageKey: stored.key,
      sha256: stored.sha256,
      mimeType: "application/pdf",
      sizeBytes: pdf.length,
      smsSentAt: new Date(),
    }).returning();
    await db.insert(schema.results).values({ ...r.result, documentId: doc.id, patientId: patient.id, takenOn: r.date, enteredBy: "lab" });
  }
  await db.insert(schema.reminders).values({
    patientId: patient.id,
    title: "HbA1c",
    dueOn: "2026-12-12",
    createdBy: "lab",
    institutionId: lab.id,
  });
  console.log(`
Demo data created (dummy only).
  Lab sign in:   /lab/login  manager@demo.lab / demo-password-1   (counter@demo.lab / demo-password-2)
  Patient:       /login  phone 01700000001  (with SMS_DRIVER=console the code prints in the server log)
  e-Report ID:   ${patient.publicId}
`);
}

const cmd = process.argv[2];
(cmd === "admin" ? seedAdmin() : cmd === "demo" ? seedDemo() : Promise.reject(new Error("Use: seed admin | seed demo")))
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
