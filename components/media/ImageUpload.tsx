"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/media/compressImage";
import { STORAGE_BUCKET } from "@/lib/media/storage";

interface Props {
  /** Prefix i bucketen, t.ex. "hero/hem" eller "projekt/<slug>/omslag" */
  pathPrefix: string;
  label?: string;
  onUploaded: (path: string) => void | Promise<void>;
  compact?: boolean;
}

export function ImageUpload({ pathPrefix, label = "Byt bild", onUploaded, compact }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const { blob, extension, contentType } = await compressImage(file, { maxSide: 2200, quality: 0.84 });
      const key = `${pathPrefix}/${Date.now()}.${extension}`;

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(key, blob, {
          contentType,
          upsert: true,
        });

      if (uploadError) throw uploadError;
      await onUploaded(key);
    } catch (e) {
      console.error("[ImageUpload]", e);
      setError(e instanceof Error ? e.message : "Kunde inte ladda upp bilden.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={compact ? "inline-block" : "block"}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={
          compact
            ? "w-9 h-9 rounded-full bg-skin-accent border-2 border-skin-ink flex items-center justify-center shadow-md disabled:opacity-60"
            : "inline-flex items-center gap-2 px-4 py-2.5 bg-skin-accent border-2 border-skin-ink rounded-full font-semibold text-skin-ink text-sm disabled:opacity-60"
        }
        aria-label={label}
      >
        {busy ? (
          <span className="w-4 h-4 rounded-full border-2 border-skin-ink border-t-transparent animate-spin" />
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" stroke="#142028" strokeWidth="1.8" fill="none" />
            <circle cx="9" cy="11" r="2" stroke="#142028" strokeWidth="1.6" fill="none" />
            <path d="M3 17l5-5 4 3 3-3 6 5" stroke="#142028" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
          </svg>
        )}
        {!compact && <span>{busy ? "Laddar upp …" : label}</span>}
      </button>
      {error && <div className="mt-1 text-[11px] text-[#C76A3F]">{error}</div>}
    </div>
  );
}
