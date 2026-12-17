"use client";

import Image from "next/image";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { createPhotoUpload } from "../actions";

const MAX_MB = 10;

/** Lets the admin upload, reorder and remove photos. The first photo is the cover. */
export function PhotoUploader({
  value,
  onChange,
  max = 10,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setUploading(true);
    const added: string[] = [];
    try {
      for (const file of Array.from(files).slice(0, max - value.length)) {
        if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not a photo.`);
        if (file.size > MAX_MB * 1024 * 1024) throw new Error(`${file.name} is larger than ${MAX_MB} MB.`);
        const { path, token, publicUrl } = await createPhotoUpload(file.name);
        const { error } = await browserClient().storage.from("product-images").uploadToSignedUrl(path, token, file, {
          contentType: file.type,
        });
        if (error) throw error;
        added.push(publicUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      onChange([...value, ...added]);
      setUploading(false);
    }
  }

  const move = (i: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {value.map((url, i) => (
            <li key={url} className="space-y-1">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-blush/40">
                <Image src={url} alt="" fill sizes="150px" className="object-cover" />
                {i === 0 && max > 1 && (
                  <span className="absolute left-1 top-1 rounded-full bg-ink/80 px-2 py-0.5 text-[0.65rem] text-cream">Cover</span>
                )}
              </div>
              <div className="flex justify-between text-xs">
                {i > 0 ? (
                  <button type="button" className="underline" onClick={() => move(i, 0)}>
                    Make cover
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" className="text-rose underline" onClick={() => onChange(value.filter((u) => u !== url))}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {value.length < max && (
        <label className={`btn btn-outline cursor-pointer ${uploading ? "pointer-events-none opacity-50" : ""}`}>
          {uploading ? "Uploading…" : value.length ? "Add more photos" : "Upload photos"}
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
      )}
      {error && <p className="text-sm text-rose">{error}</p>}
    </div>
  );
}
