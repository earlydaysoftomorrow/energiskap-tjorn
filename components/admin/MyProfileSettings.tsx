"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";
import { transformedUrl } from "@/lib/media/storage";

interface Props {
  userId: string;
  initialDisplayName: string;
  initialAvatarPath: string | null;
}

/**
 * Snabbinställningar för den egna profilen. Används som avatar + namn visas
 * som författare på inlägg.
 */
export function MyProfileSettings({ userId, initialDisplayName, initialAvatarPath }: Props) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [avatarPath, setAvatarPath] = useState<string | null>(initialAvatarPath);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function saveName() {
    const val = displayName.trim();
    if (!val || val === initialDisplayName) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("profiles").update({ display_name: val }).eq("id", userId);
    setBusy(false);
    setSaved(true);
    router.refresh();
  }

  async function saveAvatar(path: string | null) {
    setAvatarPath(path);
    setBusy(true);
    const supabase = createClient();
    await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId);
    setBusy(false);
    setSaved(true);
    router.refresh();
  }

  const avatarUrl = avatarPath
    ? transformedUrl(avatarPath, { width: 128, height: 128, resize: "cover" })
    : null;

  return (
    <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5">
      <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Min profil</h2>
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="w-20 h-20 rounded-full object-cover border border-skin-border" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-skin-cream border border-skin-border flex items-center justify-center text-[22px] font-serif font-semibold text-skin-ink">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <ImageUpload
              pathPrefix={`avatars/${userId}`}
              label={avatarPath ? "Byt bild" : "Lägg till"}
              onUploaded={(p) => void saveAvatar(p)}
              compact
            />
            {avatarPath && (
              <button
                type="button"
                onClick={() => void saveAvatar(null)}
                className="text-[11px] text-skin-muted hover:text-skin-ink underline"
              >
                Ta bort
              </button>
            )}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <label className="block">
            <span className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em]">
              Namn (visas som författare)
            </span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => { setDisplayName(e.target.value); setSaved(false); }}
              onBlur={() => void saveName()}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/30"
            />
          </label>
          <p className="mt-2 text-[11.5px] text-skin-muted">
            Avatar och namn syns på dina inlägg i flödet.
          </p>
          {busy && <p className="mt-1 text-[10.5px] text-skin-muted">Sparar …</p>}
          {!busy && saved && <p className="mt-1 text-[10.5px] text-skin-primary">✓ Sparat</p>}
        </div>
      </div>
    </section>
  );
}
