"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";
import { transformedUrl } from "@/lib/media/storage";
import type { ActivityImage } from "@/lib/cms/blocks";

interface Props {
  activityId: string;
  slug: string;
  initial: ActivityImage[];
  canEdit: boolean;
}

export function ActivityImages({ activityId, slug, initial, canEdit }: Props) {
  const router = useRouter();
  const [images, setImages] = useState<ActivityImage[]>(initial);
  const [busy, setBusy] = useState(false);

  async function persist(next: ActivityImage[]) {
    setImages(next);
    setBusy(true);
    const supabase = createClient();
    await supabase.from("activities").update({ images: next }).eq("id", activityId);
    setBusy(false);
    router.refresh();
  }

  if (!canEdit && images.length === 0) return null;

  return (
    <section className="mt-8">
      {canEdit && (
        <div className="mb-3 flex items-center justify-between">
          <div className="text-xs font-semibold text-skin-muted uppercase tracking-[0.06em]">
            Utvalda bilder
          </div>
          <ImageUpload
            pathPrefix={`aktiviteter/${slug}/utvalda`}
            label="Lägg till bild"
            onUploaded={(path) => void persist([...images, { path }])}
            compact
          />
        </div>
      )}
      {images.length > 0 && (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
          {images.map((img, i) => {
            const url = transformedUrl(img.path, { width: 600, height: 400, resize: "cover" });
            return (
              <figure key={`${img.path}-${i}`} className="relative group">
                {url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt={img.alt ?? ""}
                    className="w-full aspect-[3/2] object-cover rounded-[14px] border border-skin-border"
                  />
                )}
                {canEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => void persist(images.filter((_, idx) => idx !== i))}
                      aria-label="Ta bort"
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-skin-ink/80 text-skin-cream text-xs opacity-0 group-hover:opacity-100 transition"
                    >
                      ×
                    </button>
                    <input
                      type="text"
                      defaultValue={img.caption ?? ""}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        const next = images.map((it, idx) =>
                          idx === i ? { ...it, caption: v || undefined } : it,
                        );
                        if (next[i].caption !== img.caption) void persist(next);
                      }}
                      placeholder="Bildtext"
                      className="absolute left-2 right-2 bottom-2 px-2 py-1 bg-white/90 text-xs rounded opacity-0 group-hover:opacity-100 transition"
                    />
                  </>
                )}
                {!canEdit && img.caption && (
                  <figcaption className="mt-1.5 text-[12px] text-skin-muted italic">
                    {img.caption}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      )}
      {busy && canEdit && <div className="mt-2 text-[11px] text-skin-muted">Sparar …</div>}
    </section>
  );
}
