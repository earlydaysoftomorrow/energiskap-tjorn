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

interface Props {
  pageId: string;
  initialBox: HeroBox;
  initialOverlay: HeroOverlay;
}

const POSITIONS: HeroPosition[] = [
  "top-left", "top-center", "top-right",
  "center-left", "center", "center-right",
  "bottom-left", "bottom-center", "bottom-right",
];

export function HeroSettingsPanel({ pageId, initialBox, initialOverlay }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<HeroBox>(initialBox);
  const [overlay, setOverlay] = useState<HeroOverlay>(initialOverlay);
  const [busy, setBusy] = useState(false);

  async function save(nextBox: HeroBox, nextOverlay: HeroOverlay) {
    setBox(nextBox);
    setOverlay(nextOverlay);
    setBusy(true);
    const supabase = createClient();
    await supabase.from("pages").update({ hero_box: nextBox, hero_overlay: nextOverlay }).eq("id", pageId);
    setBusy(false);
    router.refresh();
  }

  function updateBox(patch: Partial<HeroBox>) {
    void save({ ...box, ...patch }, overlay);
  }
  function updateOverlay(patch: Partial<HeroOverlay>) {
    void save(box, { ...overlay, ...patch });
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="absolute top-4 right-32 z-30 w-9 h-9 bg-skin-ink text-skin-cream rounded-full flex items-center justify-center shadow-lg"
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
    <div className="absolute top-4 right-4 z-40 w-80 max-h-[85vh] overflow-y-auto bg-skin-cream border-2 border-skin-ink rounded-[18px] p-5 shadow-2xl">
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
          Innehållsruta
        </div>

        <div className="mb-3">
          <div className="text-[11px] font-semibold text-skin-ink mb-1">Placering</div>
          <div className="grid grid-cols-3 gap-1 aspect-[3/2] max-w-[140px]">
            {POSITIONS.map((pos) => (
              <button
                key={pos}
                onClick={() => updateBox({ position: pos })}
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

        <Slider label="Avstånd X" value={box.offset_x} min={0} max={200} onChange={(v) => updateBox({ offset_x: v })} />
        <Slider label="Avstånd Y" value={box.offset_y} min={0} max={400} onChange={(v) => updateBox({ offset_y: v })} />
        <Slider label="Max bredd" value={box.max_width} min={240} max={900} onChange={(v) => updateBox({ max_width: v })} />
        <Slider label="Rundning" value={box.border_radius} min={0} max={50} onChange={(v) => updateBox({ border_radius: v })} />
        <Slider label="Ram" value={box.border_width} min={0} max={6} onChange={(v) => updateBox({ border_width: v })} />
        <Slider
          label="Opacitet"
          value={Math.round(box.background_opacity * 100)}
          min={0}
          max={100}
          onChange={(v) => updateBox({ background_opacity: v / 100 })}
          suffix="%"
        />

        <div className="mt-3">
          <ColorPicker
            label="Bakgrundsfärg"
            value={box.background_color}
            onChange={(c) => updateBox({ background_color: c ?? "#F5EEE0" })}
            allowClear={false}
          />
        </div>
        <div className="mt-2">
          <ColorPicker
            label="Textfärg"
            value={box.text_color}
            onChange={(c) => updateBox({ text_color: c ?? "#142028" })}
            allowClear={false}
          />
        </div>
      </section>

      <section className="pt-4">
        <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">
          Overlay på bakgrundsbild
        </div>
        <Slider
          label="Styrka"
          value={Math.round(overlay.opacity * 100)}
          min={0}
          max={90}
          onChange={(v) => updateOverlay({ opacity: v / 100 })}
          suffix="%"
        />
        <div className="mt-2">
          <ColorPicker
            label="Overlay-färg"
            value={overlay.color}
            onChange={(c) => updateOverlay({ color: c ?? "#000000" })}
            allowClear={false}
          />
        </div>
        <label className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-skin-ink">
          Gradient
          <select
            value={overlay.gradient}
            onChange={(e) => updateOverlay({ gradient: e.target.value as HeroOverlay["gradient"] })}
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
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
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
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}
