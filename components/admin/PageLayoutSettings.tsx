"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ColorPicker } from "@/components/cms/ColorPicker";
import type { ContentWidth } from "@/lib/cms/blocks";

type Table = "pages" | "projects" | "groups" | "activities";

interface Props {
  table: Table;
  rowId: string;
  initialWidth: ContentWidth;
  initialBg: string | null;
}

const WIDTH_LABEL: Record<ContentWidth, string> = {
  narrow: "Smal",
  wide: "Bred",
  full: "Full",
};

const WIDTH_BLURB: Record<ContentWidth, string> = {
  narrow: "Löpande text, lätt att läsa",
  wide: "Ger plats för galleri och kort",
  full: "Fyller hela fönstret",
};

export function PageLayoutSettings({ table, rowId, initialWidth, initialBg }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState<ContentWidth>(initialWidth);
  const [bg, setBg] = useState<string | null>(initialBg);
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
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-skin-cream border border-skin-border text-skin-ink rounded-full text-[12px] font-semibold"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
          <path d="M3 9h18" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        Layout: {WIDTH_LABEL[width]}
      </button>
    );
  }

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen(false)}
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-skin-ink text-skin-cream rounded-full text-[12px] font-semibold"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Layout
      </button>
      <div className="absolute top-full right-0 mt-2 w-72 bg-white border border-skin-border rounded-[14px] p-4 shadow-xl z-50">
        <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">
          Innehållsbredd
        </div>
        <div className="flex gap-1 mb-4">
          {(["narrow", "wide", "full"] as ContentWidth[]).map((w) => (
            <button
              key={w}
              onClick={() => {
                setWidth(w);
                void save({ content_width: w });
              }}
              className={`flex-1 px-2 py-1.5 rounded-full text-[12px] font-semibold ${
                width === w ? "bg-skin-ink text-skin-cream" : "bg-skin-cream text-skin-ink border border-skin-border"
              }`}
            >
              {WIDTH_LABEL[w]}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-skin-muted mb-4">{WIDTH_BLURB[width]}</p>

        <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em] mb-2">
          Bakgrundsfärg
        </div>
        {bg === null ? (
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-block w-5 h-5 rounded-full border-2 border-skin-border bg-[conic-gradient(from_0deg,rgba(0,0,0,0.05),rgba(0,0,0,0))]" />
            <span className="text-[12.5px] text-skin-ink flex-1">
              Använder sajtens standardfärg
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-block w-5 h-5 rounded-full border-2 border-skin-border" style={{ background: bg }} />
            <span className="text-[12.5px] text-skin-ink flex-1">Egen färg på denna sida</span>
            <button
              onClick={() => {
                setBg(null);
                void save({ background_color: null });
              }}
              className="text-[11px] text-skin-primary underline underline-offset-2"
            >
              Använd sajtens standard
            </button>
          </div>
        )}
        <ColorPicker
          value={bg ?? undefined}
          onChange={(c) => {
            setBg(c ?? null);
            void save({ background_color: c ?? null });
          }}
          label="Välj"
          allowClear={false}
        />

        {busy && <div className="mt-2 text-[11px] text-skin-muted">Sparar …</div>}
      </div>
    </div>
  );
}
