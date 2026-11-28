import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, maskPhone, formatPhone } from "../src/lib/phone";
import { namesMatch, firstName, ageFrom } from "../src/lib/names";
import { encryptBuffer, decryptBuffer, hashPassword, verifyPassword, randomPublicId, hmac } from "../src/lib/crypto";
import { smsSegments, smsTemplates } from "../src/lib/sms";
import { sniffMime } from "../src/lib/storage";

test("phone numbers normalise to 8801XXXXXXXXX", () => {
  assert.equal(normalizePhone("01712345678"), "8801712345678");
  assert.equal(normalizePhone("+880 1712-345678"), "8801712345678");
  assert.equal(normalizePhone("8801712345678"), "8801712345678");
  assert.equal(normalizePhone("০১৭১২৩৪৫৬৭৮"), "8801712345678"); // Bangla digits
  assert.equal(normalizePhone("01212345678"), null); // invalid operator prefix
  assert.equal(normalizePhone("0171234567"), null); // too short
  assert.equal(maskPhone("8801712345678"), "017••••5678");
  assert.equal(formatPhone("8801712345678"), "01712-345678");
});

test("name check ignores honorifics, case and punctuation but nothing else", () => {
  assert.ok(namesMatch("MD. RAFIQ ISLAM", "Md Rafiq Islam"));
  assert.ok(namesMatch("Mrs. Ayesha  Rahman", "ayesha rahman"));
  assert.ok(namesMatch("Mohammad Karim", "Md. Karim"));
  assert.ok(!namesMatch("Rafiq Hossain", "Md. Rafiq Islam"));
  assert.ok(!namesMatch("Ayesha Rahman", "Ayesha Rahman Khan"));
  assert.ok(!namesMatch("Md.", "Mr.")); // empty after honorifics never matches
  assert.equal(firstName("Md. Rafiq Islam"), "Rafiq");
  assert.equal(ageFrom("2000-12-31", new Date("2026-11-28")), 25);
});

test("file encryption round-trips and detects tampering", () => {
  const plain = Buffer.from("%PDF-1.4 hello");
  const enc = encryptBuffer(plain);
  assert.notDeepEqual(enc.subarray(29), plain);
  assert.deepEqual(decryptBuffer(enc), plain);
  enc[enc.length - 1] ^= 0xff;
  assert.throws(() => decryptBuffer(enc));
});

test("passwords hash with scrypt and verify", () => {
  const h = hashPassword("correct horse battery");
  assert.ok(verifyPassword("correct horse battery", h));
  assert.ok(!verifyPassword("wrong", h));
});

test("public IDs avoid confusable characters", () => {
  for (let i = 0; i < 200; i++) assert.match(randomPublicId(), /^ER-[2-9A-HJKMNP-Z]{6}$/);
  assert.equal(hmac("a"), hmac("a"));
});

test("SMS never contains test names and Bangla fits in one segment", () => {
  const bn = smsTemplates.reportReady("bn");
  const en = smsTemplates.reportReady("en");
  for (const s of [bn, en]) assert.ok(!/blood|count|hba1c|x-ray/i.test(s));
  assert.equal(smsSegments(smsTemplates.login("123456", "bn")), 1);
  assert.equal(smsSegments(bn), 1);
  assert.equal(smsSegments(smsTemplates.doctorCode("123456", "bn")), 1);
  assert.equal(smsSegments(smsTemplates.reminderDue("bn")), 1);
  assert.ok(!/hba1c|sugar|blood/i.test(smsTemplates.reminderDue("en")));
  assert.equal(smsSegments(smsTemplates.labLink("123456", "Popular Diagnostic Centre Barishal", "bn")), 1);
});

test("uploads are typed by their bytes, not their name", () => {
  assert.equal(sniffMime(Buffer.from("%PDF-1.7\n")), "application/pdf");
  assert.equal(sniffMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(sniffMime(Buffer.from("<html>")), null);
});

import { parseNumber, readResultRows } from "../src/lib/analytes";
import { addMonths } from "../src/lib/reminders";

test("result numbers accept Bangla digits and reject junk", () => {
  assert.equal(parseNumber("7.2"), 7.2);
  assert.equal(parseNumber("৭.২"), 7.2);
  assert.equal(parseNumber("7,2"), 7.2);
  assert.equal(parseNumber(""), null);
  assert.equal(parseNumber("7.2 high"), null);
});

test("result rows: blank rows skipped, bad rows refused", () => {
  const ok = new FormData();
  ok.set("r0_analyte", "hba1c");
  ok.set("r0_value", "6.9");
  ok.set("r0_unit", "%");
  ok.set("r0_low", "4");
  ok.set("r0_high", "5.6");
  assert.deepEqual(readResultRows(ok).rows[0], { analyte: "hba1c", label: "HbA1c", value: 6.9, unit: "%", refLow: 4, refHigh: 5.6 });
  const bad = new FormData();
  bad.set("r0_analyte", "");
  bad.set("r0_value", "6.9");
  assert.equal(readResultRows(bad).error, "invalid");
  const reversed = new FormData();
  reversed.set("r0_analyte", "hba1c");
  reversed.set("r0_value", "6.9");
  reversed.set("r0_low", "9");
  reversed.set("r0_high", "4");
  assert.equal(readResultRows(reversed).error, "invalid");
});

test("reminder months land on a real date", () => {
  assert.equal(addMonths("2026-11-28", 3), "2027-02-28");
  assert.equal(addMonths("2026-08-31", 6), "2027-02-28");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
});
