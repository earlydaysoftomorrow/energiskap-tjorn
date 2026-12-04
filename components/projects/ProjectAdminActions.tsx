"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { NewProjectDialog } from "./NewProjectDialog";

export function ProjectAdminActions() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-skin-ink text-skin-cream rounded-full text-[13px] font-semibold"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        Nytt projekt
      </button>
      {open && (
        <NewProjectDialog
          onClose={() => setOpen(false)}
          onCreated={(slug) => {
            setOpen(false);
            router.push(`/tjorn/projekt/${slug}`);
          }}
        />
      )}
    </>
  );
}
