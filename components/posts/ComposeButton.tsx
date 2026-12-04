"use client";

import { useState } from "react";
import { ComposePostDialog } from "./ComposePostDialog";

export function ComposeButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Skriv nytt inlägg"
        className={
          compact
            ? "w-10 h-10 bg-skin-ink text-skin-cream rounded-full flex items-center justify-center"
            : "px-4 py-2.5 bg-skin-ink text-skin-cream rounded-full text-[13.5px] font-semibold flex items-center gap-2"
        }
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        {!compact && <span>Nytt inlägg</span>}
      </button>
      {open && <ComposePostDialog onClose={() => setOpen(false)} />}
    </>
  );
}
