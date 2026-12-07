"use client";

import Link from "next/link";

/**
 * Knapp i toppmenyn för att skapa en ny sida.
 * Länkar till /admin/ny-sida (befintlig route).
 */
export function NewPageButton({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/admin/ny-sida"
      aria-label="Skapa ny sida"
      className={
        compact
          ? "w-10 h-10 bg-skin-cream text-skin-ink border-[1.5px] border-skin-ink rounded-full flex items-center justify-center no-underline"
          : "px-4 py-2.5 bg-skin-cream text-skin-ink border-[1.5px] border-skin-ink rounded-full text-[13.5px] font-semibold flex items-center gap-2 no-underline"
      }
    >
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6z"
          stroke="currentColor"
          strokeWidth="1.8"
          fill="none"
          strokeLinejoin="round"
        />
        <path d="M14 3v6h6M12 12v6M9 15h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
      {!compact && <span>Ny sida</span>}
    </Link>
  );
}
