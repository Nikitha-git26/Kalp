"use client";

import Image from "next/image";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { createPhotoUpload } from "../actions";

const MAX_SOURCE_MB = 30;
const MAX_SIDE = 1600; // pixels; plenty for a sharp product photo on any screen
const JPEG_QUALITY = 0.82;

/**
 * Shrinks a phone photo (often 3–8 MB) to a sharp JPEG of a few hundred KB before uploading,
 * and turns it the right way up.
 */
async function compress(file: File): Promise<Blob> {
  const source = await openPhoto(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source) source.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  if (!blob) throw new Error(`${file.name} couldn't be compressed.`);
  // A photo that was already small stays as it is.
  return scale === 1 && file.type === "image/jpeg" && file.size < blob.size ? file : blob;
}

/** Opens a photo upright. Older phones without createImageBitmap options fall back to an <img>. */
async function openPhoto(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new window.Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      throw new Error(`${file.name} couldn't be opened. Please choose a JPG or PNG photo.`);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Upload, reorder and remove photos. The first photo is the main photo shown in the shop. */
export function PhotoUploader({
  value,
  onChange,
  max = 10,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
}) {
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const picked = Array.from(files).slice(0, max - value.length);
    const added: string[] = [];
    try {
      for (const [i, file] of picked.entries()) {
        setProgress(picked.length > 1 ? `Uploading photo ${i + 1} of ${picked.length}…` : "Uploading photo…");
        if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not a photo.`);
        if (file.size > MAX_SOURCE_MB * 1024 * 1024) throw new Error(`${file.name} is larger than ${MAX_SOURCE_MB} MB.`);
        const photo = await compress(file);
        const { path, token, publicUrl } = await createPhotoUpload("photo.jpg");
        const { error } = await browserClient().storage.from("product-images").uploadToSignedUrl(path, token, photo, {
          contentType: "image/jpeg",
        });
        if (error) throw error;
        added.push(publicUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      onChange([...value, ...added]);
      setProgress(null);
    }
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const pickerButton = "btn btn-outline flex-1 cursor-pointer px-3 py-3 text-[0.7rem]";
  const busy = progress !== null;

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {value.map((url, i) => (
            <li key={url} className="overflow-hidden rounded-xl bg-white ring-1 ring-line">
              <div className="relative aspect-square bg-blush/40">
                <Image src={url} alt={`Photo ${i + 1}`} fill sizes="(min-width: 640px) 200px, 45vw" className="object-cover" />
                {i === 0 && max > 1 && (
                  <span className="absolute left-2 top-2 rounded-full bg-ink/85 px-2.5 py-1 text-[0.65rem] tracking-wide text-cream">
                    ★ Main photo
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 p-1.5 text-xs">
                {max > 1 && (
                  <div className="flex">
                    <button type="button" aria-label="Move left" className="h-9 w-9 rounded-lg disabled:opacity-30" disabled={i === 0} onClick={() => move(i, i - 1)}>
                      ←
                    </button>
                    <button type="button" aria-label="Move right" className="h-9 w-9 rounded-lg disabled:opacity-30" disabled={i === value.length - 1} onClick={() => move(i, i + 1)}>
                      →
                    </button>
                  </div>
                )}
                {i > 0 && (
                  <button type="button" className="h-9 rounded-lg px-1 underline" onClick={() => move(i, 0)}>
                    Make main
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Remove photo"
                  className="ml-auto h-9 rounded-lg px-1 text-rose underline"
                  onClick={() => onChange(value.filter((u) => u !== url))}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {value.length < max && (
        <div className={`flex gap-2 ${busy ? "pointer-events-none opacity-50" : ""}`}>
          <label className={pickerButton}>
            Choose from gallery
            <input
              type="file"
              accept="image/*"
              multiple={max > 1}
              className="sr-only"
              onChange={(e) => {
                upload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <label className={pickerButton}>
            Take a photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                upload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      )}
      {progress && <p className="text-sm text-muted" role="status">{progress}</p>}
      {error && <p className="text-sm text-rose" role="alert">{error}</p>}
      {max > 1 && value.length > 1 && <p className="text-xs text-muted">Use the arrows to change the order. The ★ main photo is shown first in the shop.</p>}
    </div>
  );
}
