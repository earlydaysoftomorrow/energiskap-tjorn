"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface Props {
  pageId: string;
  initialInNav: boolean;
  initialNavOrder: number | null;
}

export function PageNavSettings({ pageId, initialInNav, initialNavOrder }: Props) {
  const router = useRouter();
  const [inNav, setInNav] = useState(initialInNav);
  const [navOrder, setNavOrder] = useState(initialNavOrder);
  const [busy, setBusy] = useState(false);

  async function save(patch: { in_nav?: boolean; nav_order?: number | null }) {
    setBusy(true);
    const supabase = createClient();
    await supabase.from("pages").update(patch).eq("id", pageId);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="inline-flex items-center gap-3 bg-skin-cream border border-skin-border rounded-full px-3 py-1.5">
      <label className="flex items-center gap-2 text-[12px] font-semibold text-skin-ink">
        <button
          type="button"
          role="switch"
          aria-checked={inNav}
          onClick={() => {
            const next = !inNav;
            setInNav(next);
            void save({ in_nav: next });
          }}
          className={`relative w-9 h-5 rounded-full transition ${inNav ? "bg-skin-ink" : "bg-skin-border"}`}
        >
          <span
            className={`absolute top-0.5 w-4 h-4 rounded-full bg-skin-cream transition ${
              inNav ? "left-[18px]" : "left-0.5"
            }`}
          />
        </button>
        Visas i toppmeny
      </label>
      {inNav && (
        <label className="flex items-center gap-1 text-[11px] text-skin-muted">
          Ordning
          <input
            type="number"
            value={navOrder ?? ""}
            onChange={(e) => {
              const v = e.target.value ? Number(e.target.value) : null;
              setNavOrder(v);
              void save({ nav_order: v });
            }}
            className="w-14 px-2 py-0.5 border border-skin-border rounded text-sm bg-white"
          />
        </label>
      )}
      {busy && <span className="text-[11px] text-skin-muted">sparar …</span>}
    </div>
  );
}
