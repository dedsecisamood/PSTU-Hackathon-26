"use client";

import { useActionState, useRef, useState } from "react";
import { uploadOwnDocument, type UploadState } from "@/app/actions/patient";
import { SubmitButton } from "@/components/forms";
import { Icon, Notice } from "@/components/ui";
import type { Dict } from "@/i18n/dict";

const MAX = 4 * 1024 * 1024;
const MAX_SIDE = 2000;

/** Re-encodes large photos as JPEG, longest side 2000px. Returns the original if already small. */
async function shrinkImage(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size <= 1.5 * 1024 * 1024) return file;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.85));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

/**
 * Sharpness check: variance of the Laplacian on a downscaled greyscale copy.
 * Low variance means few edges, i.e. a blurry photo. The threshold is set low
 * on purpose so that only clearly unreadable photos are refused.
 */
async function sharpness(file: File): Promise<number> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
  const w = Math.max(8, Math.round(bmp.width * scale));
  const h = Math.max(8, Math.round(bmp.height * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  let sum = 0;
  let sq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
      sum += lap;
      sq += lap * lap;
      n++;
    }
  }
  const mean = sum / n;
  return sq / n - mean * mean;
}

const BLUR_THRESHOLD = 35;

export function AddForm({ t, kinds }: { t: Dict["app"]["add"]; kinds: Dict["app"]["kinds"] }) {
  const [state, action] = useActionState<UploadState, FormData>(uploadOwnDocument, {});
  const [preview, setPreview] = useState<{ url?: string; name: string; pdf: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const today = new Date().toISOString().slice(0, 10);

  async function onFile(f: File | undefined) {
    setError(null);
    setPreview(null);
    if (!f) return;
    const pdf = f.type === "application/pdf";
    if (!pdf && !/^image\/(jpeg|png|webp)$/.test(f.type)) return fail(t.badType);
    if (pdf && f.size > MAX) return fail(t.tooBig);
    if (!pdf) {
      setChecking(true);
      try {
        if ((await sharpness(f)) < BLUR_THRESHOLD) return fail(t.blurry);
        // Phone photos are often 3-8 MB. Shrink them: faster on slow
        // connections, and still sharp enough to read every line.
        const small = await shrinkImage(f);
        if (small !== f && input.current) {
          const dt = new DataTransfer();
          dt.items.add(small);
          input.current.files = dt.files;
          f = small;
        }
      } catch {
        /* If the browser can't decode it, let the server decide. */
      } finally {
        setChecking(false);
      }
      if (f.size > MAX) return fail(t.tooBig);
    }
    setPreview({ url: pdf ? undefined : URL.createObjectURL(f), name: f.name, pdf });
  }

  function fail(msg: string) {
    setError(msg);
    if (input.current) input.current.value = "";
  }

  return (
    <form action={action} className="space-y-5">
      <label className="card flex cursor-pointer flex-col items-center justify-center gap-3 border-2 border-dashed border-transparent p-6 text-center transition hover:border-brand/30">
        {preview?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview.url} alt="" className="max-h-72 rounded-xl object-contain" />
        ) : preview?.pdf ? (
          <span className="flex items-center gap-2 text-[16px] font-medium">
            <Icon name="doc" className="size-6 text-brand" /> {preview.name}
          </span>
        ) : (
          <>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand">
              <Icon name="camera" className="size-7" />
            </span>
            <span className="text-[17px] font-semibold text-brand">{checking ? t.checking : t.choose}</span>
          </>
        )}
        {preview && <span className="text-[14px] text-brand">{t.change}</span>}
        <input
          ref={input}
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          capture={undefined}
          required
          className="sr-only"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>

      {error && <Notice tone="error">{error}</Notice>}

      <div className="card space-y-5 p-5">
        <label className="block">
          <span className="field-label">{t.titleField}</span>
          <input name="title" required maxLength={120} placeholder={t.titlePlaceholder} className="field-input" />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">{t.kind}</span>
            <select name="kind" defaultValue="lab_report" className="field-input">
              {(Object.keys(kinds) as (keyof typeof kinds)[]).map((k) => (
                <option key={k} value={k}>
                  {kinds[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">{t.date}</span>
            <input name="reportDate" type="date" required max={today} defaultValue={today} className="field-input" />
          </label>
        </div>
      </div>

      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending={t.saving}>{t.save}</SubmitButton>
    </form>
  );
}
