"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";
import { ColorPicker } from "@/components/cms/ColorPicker";
import { publicUrl } from "@/lib/media/storage";
import {
  HEADING_FONT_LABEL,
  BODY_FONT_LABEL,
  DEFAULT_BUTTON_STYLE,
  type SiteSettings,
  type FontHeading,
  type FontBody,
  type ButtonStyle,
  type ButtonShape,
  BUTTON_RADIUS_PX,
} from "@/lib/cms/blocks";

interface Props {
  initial: SiteSettings;
}

const SHAPE_LABEL: Record<ButtonShape, string> = {
  pill: "Pill",
  rounded: "Rundade hörn",
  square: "Rak",
};

export function SiteSettingsForm({ initial }: Props) {
  const router = useRouter();
  const [siteName, setSiteName] = useState(initial.siteName);
  const [navTitle, setNavTitle] = useState(initial.navTitle);
  const [logoPath, setLogoPath] = useState<string | null>(initial.logoImagePath);
  const [bgColor, setBgColor] = useState<string | null>(initial.backgroundColor);
  const [footerBg, setFooterBg] = useState<string | null>(initial.footerBackgroundColor);
  const [fontHeading, setFontHeading] = useState<FontHeading>(initial.fontHeading);
  const [fontBody, setFontBody] = useState<FontBody>(initial.fontBody);
  const [button, setButton] = useState<ButtonStyle>(initial.buttonStyle);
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

  function updateButton(patch: Partial<ButtonStyle>) {
    const next = { ...button, ...patch };
    setButton(next);
    void save({ button_style: next });
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Namn och rubrik</h2>
        <label className="block mb-4">
          <span className="text-xs font-semibold text-skin-ink">Sajtens namn</span>
          <input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} onBlur={() => void save({ site_name: siteName })} className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40" />
          <span className="text-[11.5px] text-skin-muted mt-1 block">Används i meta­taggar, sidfoten och som default.</span>
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Rubrik i toppmenyn</span>
          <input type="text" value={navTitle} onChange={(e) => setNavTitle(e.target.value)} onBlur={() => void save({ nav_title: navTitle })} className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40" />
          <span className="text-[11.5px] text-skin-muted mt-1 block">Visas bredvid loggan i toppmenyn.</span>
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
            <ImageUpload pathPrefix="logga" label={logoPath ? "Byt logga" : "Ladda upp logga"} onUploaded={async (path) => { setLogoPath(path); await save({ logo_image_path: path }); }} />
            {logoPath && (
              <button type="button" onClick={async () => { setLogoPath(null); await save({ logo_image_path: null }); }} className="self-start text-[12px] text-skin-muted underline underline-offset-2">
                Återgå till standardlogga
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Typsnitt</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-skin-ink">Rubriker</span>
            <select value={fontHeading} onChange={(e) => { const v = e.target.value as FontHeading; setFontHeading(v); void save({ font_heading: v }); }} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm">
              {(Object.keys(HEADING_FONT_LABEL) as FontHeading[]).map((k) => (
                <option key={k} value={k}>{HEADING_FONT_LABEL[k]}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-skin-ink">Brödtext</span>
            <select value={fontBody} onChange={(e) => { const v = e.target.value as FontBody; setFontBody(v); void save({ font_body: v }); }} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm">
              {(Object.keys(BODY_FONT_LABEL) as FontBody[]).map((k) => (
                <option key={k} value={k}>{BODY_FONT_LABEL[k]}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-3 text-[11.5px] text-skin-muted leading-[1.5]">
          Alla alternativ är öppna Google Fonts. Ändringen slår igenom på hela sajten.
          Ladda om sidan efter ändring för att se skillnad.
        </p>
      </section>

      <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Knappstil</h2>
        <div className="flex items-start gap-5 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <div className="text-[11px] font-semibold text-skin-ink mb-2">Form</div>
            <div className="flex gap-1 mb-4">
              {(["pill", "rounded", "square"] as ButtonShape[]).map((s) => (
                <button key={s} onClick={() => updateButton({ shape: s })} className={`flex-1 px-2.5 py-2 text-[12px] font-semibold ${button.shape === s ? "bg-skin-ink text-skin-cream" : "bg-skin-cream text-skin-ink border border-skin-border"}`} style={{ borderRadius: BUTTON_RADIUS_PX[s] }}>
                  {SHAPE_LABEL[s]}
                </button>
              ))}
            </div>
            <div className="mb-3">
              <ColorPicker label="Bakgrund" value={button.background_color} onChange={(c) => updateButton({ background_color: c ?? DEFAULT_BUTTON_STYLE.background_color })} allowClear={false} />
            </div>
            <div className="mb-3">
              <ColorPicker label="Text" value={button.text_color} onChange={(c) => updateButton({ text_color: c ?? DEFAULT_BUTTON_STYLE.text_color })} allowClear={false} />
            </div>
            <label className="block text-[11px] font-semibold text-skin-ink">
              Rambredd ({button.border_width}px)
              <input type="range" min={0} max={4} value={button.border_width} onChange={(e) => updateButton({ border_width: Number(e.target.value) })} className="w-full" />
            </label>
            {button.border_width > 0 && (
              <div className="mt-2">
                <ColorPicker label="Ramfärg" value={button.border_color} onChange={(c) => updateButton({ border_color: c ?? DEFAULT_BUTTON_STYLE.border_color })} allowClear={false} />
              </div>
            )}
          </div>
          <div className="w-full sm:w-auto bg-skin-cream rounded-xl p-5 flex flex-col items-center gap-3">
            <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em]">Förhandsvisning</div>
            <button
              style={{
                background: button.background_color,
                color: button.text_color,
                borderRadius: BUTTON_RADIUS_PX[button.shape],
                border: button.border_width > 0 ? `${button.border_width}px solid ${button.border_color}` : undefined,
                padding: "12px 20px",
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              Bli medlem
            </button>
          </div>
        </div>
      </section>

      <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
        <h2 className="font-serif text-xl font-semibold text-skin-ink mb-4">Bakgrundsfärger</h2>
        <div className="mb-5">
          <div className="text-[12.5px] font-semibold text-skin-ink mb-2">Sajtens standardbakgrund</div>
          <p className="text-[11.5px] text-skin-muted mb-2">Används på sidor som inte har en egen färg satt.</p>
          <ColorPicker value={bgColor ?? undefined} onChange={async (c) => { setBgColor(c ?? null); await save({ background_color: c ?? null }); }} label="Färg" />
        </div>
        <div>
          <div className="text-[12.5px] font-semibold text-skin-ink mb-2">Sidfotens bakgrund</div>
          <p className="text-[11.5px] text-skin-muted mb-2">Lämna tom för standardkräm-tonen.</p>
          <ColorPicker value={footerBg ?? undefined} onChange={async (c) => { setFooterBg(c ?? null); await save({ footer_background_color: c ?? null }); }} label="Färg" />
        </div>
      </section>

      {busy && <div className="text-[12px] text-skin-muted">Sparar …</div>}
      {saved && !busy && <div className="text-[12px] text-skin-forest">Sparat.</div>}
    </div>
  );
}
