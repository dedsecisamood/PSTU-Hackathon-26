import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { decryptBuffer, encryptBuffer, sha256 } from "./crypto";

/**
 * Report files are encrypted (AES-256-GCM) before they touch disk.
 * STORAGE_DIR should be a persistent volume on the Bangladesh VPS.
 */
const root = () => path.resolve(/* turbopackIgnore: true */ process.env.STORAGE_DIR || "./data/files");

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_TYPES = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type AllowedMime = keyof typeof ALLOWED_TYPES;

/** Trust the bytes, not the browser's claimed type. */
export function sniffMime(buf: Buffer): AllowedMime | null {
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP")
    return "image/webp";
  return null;
}

export async function saveFile(buf: Buffer): Promise<{ key: string; sha256: string }> {
  const id = crypto.randomUUID();
  const key = `${id.slice(0, 2)}/${id}.bin`;
  const full = path.join(/* turbopackIgnore: true */ root(), key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, encryptBuffer(buf), { mode: 0o600 });
  return { key, sha256: sha256(buf) };
}

export async function readFile(key: string): Promise<Buffer> {
  if (!/^[0-9a-f]{2}\/[0-9a-f-]{36}\.bin$/.test(key)) throw new Error("Bad storage key");
  return decryptBuffer(await fs.readFile(path.join(/* turbopackIgnore: true */ root(), key)));
}

export async function deleteFile(key: string): Promise<void> {
  if (!/^[0-9a-f]{2}\/[0-9a-f-]{36}\.bin$/.test(key)) return;
  await fs.rm(path.join(/* turbopackIgnore: true */ root(), key), { force: true });
}
