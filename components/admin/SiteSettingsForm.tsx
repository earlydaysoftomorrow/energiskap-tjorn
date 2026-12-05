"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";
import { ColorPicker } from "@/components/cms/ColorPicker";
import { publicUrl } from "@/lib/media/storage";
import {
  HEADING_FONT_LABEL, BODY_FONT_LABEL, DEFAULT_BUTTON_STYLE,
  type SiteSettings, type FontHeading, type FontBody,
  type ButtonStyle, type ButtonShape, BUTTON_RADIUS_PX,
} from "@/lib/cms/blocks";

interface Props { initial: SiteSettings }

const SHAPE_LABEL: Record<ButtonShape, string> = {
  pill: "Pill", rounded: "Rundade hörn", square: "Rak",
};

type Tab = "identity" | "typography" | "colors" | "buttons";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "identity", label: "Identitet", icon: "✦" },
  { id: "typography", label: "Typografi", icon: "Aa" },
  { id: "colors", label: "Färger", icon: "●" },
  { id: "buttons", label: "Knappar", icon: "▢" },
];

export function SiteSettingsForm({ initial }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("identity");
  const [siteName, setSiteName] = useState(initial.siteName);
  const [navTitle, setNavTitle] = useState(initial.navTitle);
  const [logoPath, setLogoPath] = useState<string | null>(initial.logoImagePath);
  const [bgColor, setBgColor] = useState<string | null>(initial.backgroundColor);
  const [footerBg, setFooterBg] = useState<string | null>(initial.footerBackgroundColor);
  const [bodyTextColor, setBodyTextColor] = useState<string | null>(initial.bodyTextColor);
  const [footerTextColor, setFooterTextColor] = useState<string | null>(initial.footerTextColor);
  const [bodySize, setBodySize] = useState<number>(initial.bodyTextSize);
  const [headingScale, setHeadingScale] = useState<number>(initial.headingSizeScale);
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
    <div className="flex flex-col gap-6">
      {/* Tabbar */}
      <nav aria-label="Inställningsgrupper" className="flex gap-2 overflow-x-auto no-scrollbar -mx-2 px-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap ${
              tab === t.id ? "bg-skin-ink text-skin-cream" : "bg-skin-cream text-skin-ink border border-skin-border"
            }`}
          >
            <span className="font-serif text-[12px]">{t.icon}</span>
            {t.label}
          </button>
        ))}
        <div className="ml-auto flex items-center text-[11.5px] text-skin-muted whitespace-nowrap">
          {busy ? "Sparar …" : saved ? "Sparat" : ""}
        </div>
      </nav>

      {/* Identitet */}
      {tab === "identity" && (
        <section className="flex flex-col gap-5">
          <Card title="Namn och rubrik" blurb="Dessa visas i toppen, meta­taggar och sidfoten.">
            <Field label="Sajtens namn" blurb="Används i browser-flikens titel och i copyright.">
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                onBlur={() => void save({ site_name: siteName })}
                className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white"
              />
            </Field>
            <Field label="Rubrik i toppmenyn" blurb="Visas bredvid loggan.">
              <input
                type="text"
                value={navTitle}
                onChange={(e) => setNavTitle(e.target.value)}
                onBlur={() => void save({ nav_title: navTitle })}
                className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white"
              />
            </Field>
          </Card>

          <Card title="Logga" blurb="PNG eller SVG. Rekommenderas 256×256 px med transparent bakgrund.">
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
                  onUploaded={async (path) => { setLogoPath(path); await save({ logo_image_path: path }); }}
                />
                {logoPath && (
                  <button
                    type="button"
                    onClick={async () => { setLogoPath(null); await save({ logo_image_path: null }); }}
                    className="self-start text-[12px] text-skin-muted underline underline-offset-2"
                  >
                    Återgå till standardlogga
                  </button>
                )}
              </div>
            </div>
          </Card>
        </section>
      )}

      {/* Typografi */}
      {tab === "typography" && (
        <section className="flex flex-col gap-5">
          <Card title="Typsnitt" blurb="Alla alternativ är öppna Google Fonts. Ladda om sidan efter byte för att se skillnad.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Rubriker">
                <select
                  value={fontHeading}
                  onChange={(e) => { const v = e.target.value as FontHeading; setFontHeading(v); void save({ font_heading: v }); }}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
                >
                  {(Object.keys(HEADING_FONT_LABEL) as FontHeading[]).map((k) => (
                    <option key={k} value={k}>{HEADING_FONT_LABEL[k]}</option>
                  ))}
                </select>
              </Field>
              <Field label="Brödtext">
                <select
                  value={fontBody}
                  onChange={(e) => { const v = e.target.value as FontBody; setFontBody(v); void save({ font_body: v }); }}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
                >
                  {(Object.keys(BODY_FONT_LABEL) as FontBody[]).map((k) => (
                    <option key={k} value={k}>{BODY_FONT_LABEL[k]}</option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          <Card title="Textstorlek" blurb="Grundstorlek för brödtext och en skala som gör alla rubriker större eller mindre.">
            <Field label={`Brödtext: ${bodySize}px`}>
              <input
                type="range" min={12} max={22} step={1}
                value={bodySize}
                onChange={(e) => setBodySize(Number(e.target.value))}
                onMouseUp={() => void save({ body_text_size: bodySize })}
                onTouchEnd={() => void save({ body_text_size: bodySize })}
                className="w-full"
              />
            </Field>
            <Field label={`Rubrikskala: ${headingScale.toFixed(2)}×`}>
              <input
                type="range" min={0.7} max={1.5} step={0.05}
                value={headingScale}
                onChange={(e) => setHeadingScale(Number(e.target.value))}
                onMouseUp={() => void save({ heading_size_scale: headingScale })}
                onTouchEnd={() => void save({ heading_size_scale: headingScale })}
                className="w-full"
              />
              <span className="text-[11.5px] text-skin-muted">
                1.0× = standard, 1.2× = större rubriker, 0.85× = mindre.
              </span>
            </Field>
            <div className="mt-2 p-4 bg-skin-cream rounded-xl">
              <div className="text-[10.5px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">Förhandsvisning</div>
              <h3 style={{ fontSize: `calc(1.875rem * ${headingScale})`, fontFamily: "var(--font-heading)" }} className="font-semibold text-skin-ink">
                En rubrik på den här skalan
              </h3>
              <p style={{ fontSize: `${bodySize}px`, fontFamily: "var(--font-body)" }} className="mt-2 text-skin-ink leading-[1.6]">
                En brödtext på den här storleken. Såhär ser den ut i texten på sajten.
              </p>
            </div>
          </Card>
        </section>
      )}

      {/* Färger */}
      {tab === "colors" && (
        <section className="flex flex-col gap-5">
          <Card title="Sajtens färger" blurb="Styr grundfärgen bakom allt innehåll, och färgen på bröd­texten.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Standardbakgrund">
                <ColorPicker
                  value={bgColor ?? undefined}
                  onChange={async (c) => { setBgColor(c ?? null); await save({ background_color: c ?? null }); }}
                  label="Färg"
                />
                <span className="text-[11.5px] text-skin-muted">Används på sidor som inte har egen färg.</span>
              </Field>
              <Field label="Brödtextens färg">
                <ColorPicker
                  value={bodyTextColor ?? undefined}
                  onChange={async (c) => { setBodyTextColor(c ?? null); await save({ body_text_color: c ?? null }); }}
                  label="Färg"
                />
                <span className="text-[11.5px] text-skin-muted">Appliceras på all brödtext.</span>
              </Field>
            </div>
          </Card>
          <Card title="Sidfoten" blurb="Egen bakgrund och textfärg för foten.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Bakgrund">
                <ColorPicker
                  value={footerBg ?? undefined}
                  onChange={async (c) => { setFooterBg(c ?? null); await save({ footer_background_color: c ?? null }); }}
                  label="Färg"
                />
              </Field>
              <Field label="Textfärg">
                <ColorPicker
                  value={footerTextColor ?? undefined}
                  onChange={async (c) => { setFooterTextColor(c ?? null); await save({ footer_text_color: c ?? null }); }}
                  label="Färg"
                />
              </Field>
            </div>
          </Card>
        </section>
      )}

      {/* Knappar */}
      {tab === "buttons" && (
        <section>
          <Card title="Sitewide knappstil" blurb="Styr utseendet på de primära knapparna (hero-CTA, logga in osv).">
            <div className="flex items-start gap-5 flex-wrap">
              <div className="flex-1 min-w-[220px] flex flex-col gap-3">
                <Field label="Form">
                  <div className="flex gap-1 mt-1">
                    {(["pill", "rounded", "square"] as ButtonShape[]).map((s) => (
                      <button
                        key={s}
                        onClick={() => updateButton({ shape: s })}
                        className={`flex-1 px-2.5 py-2 text-[12px] font-semibold ${button.shape === s ? "bg-skin-ink text-skin-cream" : "bg-skin-cream text-skin-ink border border-skin-border"}`}
                        style={{ borderRadius: BUTTON_RADIUS_PX[s] }}
                      >
                        {SHAPE_LABEL[s]}
                      </button>
                    ))}
                  </div>
                </Field>
                <ColorPicker label="Bakgrund" value={button.background_color} onChange={(c) => updateButton({ background_color: c ?? DEFAULT_BUTTON_STYLE.background_color })} allowClear={false} />
                <ColorPicker label="Text" value={button.text_color} onChange={(c) => updateButton({ text_color: c ?? DEFAULT_BUTTON_STYLE.text_color })} allowClear={false} />
                <Field label={`Rambredd: ${button.border_width}px`}>
                  <input
                    type="range" min={0} max={4}
                    value={button.border_width}
                    onChange={(e) => updateButton({ border_width: Number(e.target.value) })}
                    className="w-full"
                  />
                </Field>
                {button.border_width > 0 && (
                  <ColorPicker label="Ramfärg" value={button.border_color} onChange={(c) => updateButton({ border_color: c ?? DEFAULT_BUTTON_STYLE.border_color })} allowClear={false} />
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
                    padding: "12px 20px", fontWeight: 600, fontSize: 14,
                  }}
                >
                  Bli medlem
                </button>
                <span className="text-[11.5px] text-skin-muted text-center max-w-[200px]">
                  Appliceras på knappar med klassen <code className="font-mono">.site-btn</code>.
                </span>
              </div>
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}

function Card({ title, blurb, children }: { title: string; blurb?: string; children: React.ReactNode }) {
  return (
    <div className="bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
      <h2 className="font-serif text-xl font-semibold text-skin-ink">{title}</h2>
      {blurb && <p className="text-[12.5px] text-skin-muted mt-1 mb-4">{blurb}</p>}
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

function Field({ label, blurb, children }: { label: string; blurb?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-skin-ink">{label}</span>
      {children}
      {blurb && <span className="text-[11.5px] text-skin-muted mt-1 block">{blurb}</span>}
    </label>
  );
}
