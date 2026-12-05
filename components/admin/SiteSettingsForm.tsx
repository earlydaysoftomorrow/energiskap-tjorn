"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";
import { ColorPicker } from "@/components/cms/ColorPicker";
import { publicUrl } from "@/lib/media/storage";
import type { SiteSettings } from "@/lib/cms/blocks";

interface Props {
  initial: SiteSettings;
}

export function SiteSettingsForm({ initial }: Props) {
  const router = useRouter();
  const [siteName, setSiteName] = useState(initial.siteName);
  const [navTitle, setNavTitle] = useState(initial.navTitle);
  const [logoPath, setLogoPath] = useState<string | null>(initial.logoImagePath);
  const [bgColor, setBgColor] = useState<string | null>(initial.backgroundColor);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save(patch: Record<string, unknown>) {
    setBusy(true);
    setSaved(false);
    const supabase = createClient();
    await supabase.from("site_settings").update(patch).eq("id", "main");
    setBusy(false);
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Namn och rubrik</h2>
        <label className="block mb-4">
          <span className="text-xs font-semibold text-skin-ink">Sajtens namn</span>
          <input
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            onBlur={() => void save({ site_name: siteName })}
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
          />
          <span className="text-[11.5px] text-skin-muted mt-1 block">Används i meta­taggar, sidfoten och som default.</span>
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Rubrik i toppmenyn</span>
          <input
            type="text"
            value={navTitle}
            onChange={(e) => setNavTitle(e.target.value)}
            onBlur={() => void save({ nav_title: navTitle })}
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
          />
          <span className="text-[11.5px] text-skin-muted mt-1 block">
            Visas bredvid loggan i toppmenyn. På mobil delas texten på två rader vid första mellanslaget.
          </span>
        </label>
      </section>

      <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Logga</h2>
        <div className="flex items-start gap-5 flex-wrap">
          <div className="w-24 h-24 bg-skin-cream border border-skin-border rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0">
            {logoPath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={publicUrl(logoPath) ?? ""} alt="Logga" className="w-full h-full object-contain" />
            ) : (
              <span className="text-[11px] text-skin-muted">Ingen logga</span>
            )}
          </div>
          <div className="flex-1 min-w-[200px] flex flex-col gap-2">
            <ImageUpload
              pathPrefix="logga"
              label={logoPath ? "Byt logga" : "Ladda upp logga"}
              onUploaded={async (path) => {
                setLogoPath(path);
                await save({ logo_image_path: path });
              }}
            />
            {logoPath && (
              <button
                type="button"
                onClick={async () => {
                  setLogoPath(null);
                  await save({ logo_image_path: null });
                }}
                className="self-start text-[12px] text-skin-muted underline underline-offset-2"
              >
                Återgå till standardlogga
              </button>
            )}
            <p className="text-[11.5px] text-skin-muted leading-[1.5]">
              Rekommenderas: PNG eller SVG, 256×256 px kvadratisk med transparent bakgrund.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Standardbakgrund</h2>
        <p className="text-[12.5px] text-skin-muted mb-3">
          Färgen används på sidor som inte har en egen bakgrundsfärg satt.
        </p>
        <ColorPicker
          value={bgColor ?? undefined}
          onChange={async (c) => {
            setBgColor(c ?? null);
            await save({ background_color: c ?? null });
          }}
          label="Bakgrundsfärg"
        />
      </section>

      {busy && <div className="text-[12px] text-skin-muted">Sparar …</div>}
      {saved && !busy && <div className="text-[12px] text-skin-forest">Sparat.</div>}
    </div>
  );
}
