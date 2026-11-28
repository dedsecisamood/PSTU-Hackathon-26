import "server-only";
import crypto from "node:crypto";

function secret(): Buffer {
  const s = process.env.APP_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("APP_SECRET is not set");
    return Buffer.from("dev-only-secret-do-not-use-in-production");
  }
  return Buffer.from(s, "base64");
}

/** Keyed hash for codes, tokens and IPs. Never store raw values. */
export function hmac(value: string): string {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex");
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** Uniform random numeric code, e.g. 6 digits. */
export function randomDigits(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) out += crypto.randomInt(0, 10).toString();
  return out;
}

// No 0/O/1/I/L to avoid misreading at a busy counter.
const ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function randomPublicId(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ID_ALPHABET[crypto.randomInt(0, ID_ALPHABET.length)];
  return `ER-${s}`;
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

// ── Staff passwords (scrypt) ───────────────────────────────
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [alg, saltB64, keyB64] = stored.split("$");
  if (alg !== "scrypt" || !saltB64 || !keyB64) return false;
  const key = crypto.scryptSync(password, Buffer.from(saltB64, "base64"), 64, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(key, Buffer.from(keyB64, "base64"));
}

// ── File encryption (AES-256-GCM) ──────────────────────────
function fileKey(): Buffer {
  const k = process.env.FILE_ENCRYPTION_KEY;
  if (!k) {
    if (process.env.NODE_ENV === "production") throw new Error("FILE_ENCRYPTION_KEY is not set");
    return crypto.createHash("sha256").update("dev-only-file-key").digest();
  }
  const buf = Buffer.from(k, "base64");
  if (buf.length !== 32) throw new Error("FILE_ENCRYPTION_KEY must be 32 bytes (base64)");
  return buf;
}

/** Layout: [1 byte version][12 byte IV][16 byte tag][ciphertext] */
export function encryptBuffer(plain: Buffer): Buffer {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", fileKey(), iv);
  const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), enc]);
}

export function decryptBuffer(data: Buffer): Buffer {
  if (data[0] !== 1) throw new Error("Unknown file format");
  const iv = data.subarray(1, 13);
  const tag = data.subarray(13, 29);
  const decipher = crypto.createDecipheriv("aes-256-gcm", fileKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data.subarray(29)), decipher.final()]);
}

export function sha256(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}
