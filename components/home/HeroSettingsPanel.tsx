"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  type HeroBox,
  type HeroOverlay,
  type HeroPosition,
} from "@/lib/cms/blocks";
import { ColorPicker } from "@/components/cms/ColorPicker";

type Table = "pages" | "projects" | "groups" | "activities";

interface Props {
  table: Table;
  rowId: string;
  initialBox: HeroBox;
  initialOverlay: HeroOverlay;
  initialHeight: number;
  initialTitleOnImage: boolean;
  initialFadeBottom: boolean;
  maxHeight?: number;
}

const POSITIONS: HeroPosition[] = [
  "top-left", "top-center", "top-right",
  "center-left", "center", "center-right",
  "bottom-left", "bottom-center", "bottom-right",
];

export function HeroSettingsPanel({
  table,
  rowId,
  initialBox,
  initialOverlay,
  initialHeight,
  initialTitleOnImage,
  initialFadeBottom,
  maxHeight = 900,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<HeroBox>(initialBox);
  const [overlay, setOverlay] = useState<HeroOverlay>(initialOverlay);
  const [height, setHeight] = useState(initialHeight);
  const [titleOnImage, setTitleOnImage] = useState(initialTitleOnImage);
  const [fadeBottom, setFadeBottom] = useState(initialFadeBottom);
  const [busy, setBusy] = useState(false);

  async function save(patch: Record<string, unknown>) {
    setBusy(true);
    const supabase = createClient();
    await supabase.from(table).update(patch).eq("id", rowId);
    setBusy(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="absolute top-24 md:top-28 right-20 md:right-24 z-40 w-9 h-9 bg-skin-ink text-skin-cream rounded-full flex items-center justify-center shadow-lg"
        aria-label="Hero-inställningar"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
            stroke="currentColor"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    );
  }

  return (
    <div className="fixed top-28 md:top-32 right-4 z-50 w-80 max-h-[calc(100vh-10rem)] overflow-y-auto bg-skin-cream border-2 border-skin-ink rounded-[18px] p-5 shadow-2xl">
      <div className="flex items-center justify-between mb-3">
        <div className="font-serif text-lg font-semibold text-skin-ink">Hero-inställningar</div>
        <button
          onClick={() => setOpen(false)}
          aria-label="Stäng"
          className="w-7 h-7 rounded-full bg-skin-ink/10 flex items-center justify-center"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="#142028" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <section className="pb-4 border-b border-skin-border">
        <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">
          Bild
        </div>
        <Slider
          label="Hero-höjd"
          value={height}
          min={200}
          max={maxHeight}
          step={10}
          onChange={(v) => {
            setHeight(v);
            void save({ hero_height: v });
          }}
          suffix="px"
        />
        <ToggleRow
          label="Mjuk övergång i botten"
          value={fadeBottom}
          onChange={(v) => {
            setFadeBottom(v);
            void save({ hero_fade_bottom: v });
          }}
        />
        <ToggleRow
          label="Lägg rubrikrutan på bilden"
          value={titleOnImage}
          onChange={(v) => {
            setTitleOnImage(v);
            void save({ hero_title_on_image: v });
          }}
        />
      </section>

      {titleOnImage && (
        <section className="pt-4 pb-4 border-b border-skin-border">
          <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">
            Innehållsruta
          </div>

          <div className="mb-3">
            <div className="text-[11px] font-semibold text-skin-ink mb-1">Placering</div>
            <div className="grid grid-cols-3 gap-1 aspect-[3/2] max-w-[140px]">
              {POSITIONS.map((pos) => (
                <button
                  key={pos}
                  onClick={() => {
                    const next = { ...box, position: pos };
                    setBox(next);
                    void save({ hero_box: next });
                  }}
                  aria-label={pos}
                  aria-pressed={box.position === pos}
                  className={`rounded border ${
                    box.position === pos
                      ? "bg-skin-ink border-skin-ink"
                      : "bg-white border-skin-border hover:bg-skin-cream"
                  }`}
                />
              ))}
            </div>
          </div>

          <Slider label="Avstånd X" value={box.offset_x} min={0} max={200} onChange={(v) => {
            const next = { ...box, offset_x: v }; setBox(next); void save({ hero_box: next });
          }} />
          <Slider label="Avstånd Y" value={box.offset_y} min={0} max={400} onChange={(v) => {
            const next = { ...box, offset_y: v }; setBox(next); void save({ hero_box: next });
          }} />
          <Slider label="Max bredd" value={box.max_width} min={240} max={900} onChange={(v) => {
            const next = { ...box, max_width: v }; setBox(next); void save({ hero_box: next });
          }} />
          <Slider label="Rundning" value={box.border_radius} min={0} max={50} onChange={(v) => {
            const next = { ...box, border_radius: v }; setBox(next); void save({ hero_box: next });
          }} />
          <Slider label="Ram" value={box.border_width} min={0} max={6} onChange={(v) => {
            const next = { ...box, border_width: v }; setBox(next); void save({ hero_box: next });
          }} />
          <ToggleRow
            label="Ingen bakgrund (bara text ovanpå bild)"
            value={box.background_opacity === 0}
            onChange={(v) => {
              const next = { ...box, background_opacity: v ? 0 : 1 };
              setBox(next);
              void save({ hero_box: next });
            }}
          />

          {box.background_opacity > 0 && (
            <>
              <Slider
                label="Opacitet"
                value={Math.round(box.background_opacity * 100)}
                min={5}
                max={100}
                onChange={(v) => {
                  const next = { ...box, background_opacity: v / 100 }; setBox(next); void save({ hero_box: next });
                }}
                suffix="%"
              />
              <div className="mt-3">
                <ColorPicker
                  label="Bakgrundsfärg"
                  value={box.background_color}
                  onChange={(c) => {
                    const next = { ...box, background_color: c ?? "#F5EEE0" }; setBox(next); void save({ hero_box: next });
                  }}
                  allowClear={false}
                />
              </div>
            </>
          )}
          <div className="mt-2">
            <ColorPicker
              label="Textfärg"
              value={box.text_color}
              onChange={(c) => {
                const next = { ...box, text_color: c ?? "#142028" }; setBox(next); void save({ hero_box: next });
              }}
              allowClear={false}
            />
          </div>
        </section>
      )}

      <section className="pt-4">
        <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">
          Overlay på bakgrundsbild
        </div>
        <Slider
          label="Styrka"
          value={Math.round(overlay.opacity * 100)}
          min={0}
          max={90}
          onChange={(v) => {
            const next = { ...overlay, opacity: v / 100 }; setOverlay(next); void save({ hero_overlay: next });
          }}
          suffix="%"
        />
        <div className="mt-2">
          <ColorPicker
            label="Overlay-färg"
            value={overlay.color}
            onChange={(c) => {
              const next = { ...overlay, color: c ?? "#000000" }; setOverlay(next); void save({ hero_overlay: next });
            }}
            allowClear={false}
          />
        </div>
        <label className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-skin-ink">
          Gradient
          <select
            value={overlay.gradient}
            onChange={(e) => {
              const next = { ...overlay, gradient: e.target.value as HeroOverlay["gradient"] };
              setOverlay(next);
              void save({ hero_overlay: next });
            }}
            className="px-2 py-1 rounded border border-skin-border bg-white text-sm"
          >
            <option value="none">Jämn</option>
            <option value="top-dark">Mörk topp</option>
            <option value="bottom-dark">Mörk botten</option>
            <option value="radial-center">Vinjett</option>
          </select>
        </label>
      </section>

      {busy && <div className="mt-3 text-[11px] text-skin-muted">Sparar …</div>}
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <label className="block mb-2 text-[11px] font-semibold text-skin-ink">
      <span className="flex items-center justify-between">
        {label}
        <span className="text-skin-muted font-mono text-[11px]">
          {value}
          {suffix ?? "px"}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step ?? 1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between py-1.5 text-[11.5px] font-semibold text-skin-ink">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative w-10 h-5 rounded-full transition ${value ? "bg-skin-ink" : "bg-skin-border"}`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-skin-cream transition ${
            value ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </label>
  );
}
