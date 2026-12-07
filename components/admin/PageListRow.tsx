"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface Props {
  slug: string;
  title: string;
  visibility: string;
  inNav: boolean;
  navOrder: number | null;
  /** Nummer bland synliga nav-poster i listan — 0-indexerat */
  navIndex: number;
  /** Totala antalet nav-poster */
  navCount: number;
  /** Slug för föregående nav-post (för upp-flytt) eller null */
  prevNavSlug: string | null;
  prevNavOrder: number | null;
  /** Slug för nästa nav-post eller null */
  nextNavSlug: string | null;
  nextNavOrder: number | null;
}

export function PageListRow({
  slug, title, visibility, inNav: initialInNav,
  navIndex, navCount, prevNavSlug, prevNavOrder, nextNavSlug, nextNavOrder,
}: Props) {
  const router = useRouter();
  const [inNav, setInNav] = useState(initialInNav);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const next = !inNav;
    setInNav(next);
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("pages").update({ in_nav: next }).eq("slug", slug);
    setBusy(false);
    if (error) {
      setInNav(!next);
      console.error("[PageListRow] toggle in_nav failed:", error);
      return;
    }
    router.refresh();
  }

  async function swapWith(otherSlug: string | null, otherOrder: number | null, myOrder: number | null) {
    if (!otherSlug) return;
    setBusy(true);
    const supabase = createClient();
    // Byt plats på nav_order. Om någon saknar värde, basera på navIndex.
    const a = myOrder ?? navIndex;
    const b = otherOrder ?? 0;
    await Promise.all([
      supabase.from("pages").update({ nav_order: b }).eq("slug", slug),
      supabase.from("pages").update({ nav_order: a }).eq("slug", otherSlug),
    ]);
    setBusy(false);
    router.refresh();
  }

  const myOrder = navIndex; // används som fallback om nav_order saknas

  return (
    <li className="py-2.5 flex items-center justify-between gap-2 flex-wrap md:flex-nowrap">
      <Link
        href={`/tjorn/${slug}`}
        className="text-skin-ink font-medium no-underline hover:underline flex-1 truncate min-w-0"
      >
        {title}
      </Link>

      {visibility !== "visible" && (
        <span className="text-[11px] text-skin-muted">{visibility}</span>
      )}

      {/* Reorder-knappar — bara synliga om sidan är med i navet */}
      {inNav && navCount > 1 && (
        <div className="inline-flex items-center gap-0.5 bg-skin-cream rounded-full border border-skin-border overflow-hidden">
          <button
            type="button"
            disabled={navIndex === 0 || busy}
            onClick={() => void swapWith(prevNavSlug, prevNavOrder, myOrder)}
            aria-label={`Flytta ${title} uppåt i toppmenyn`}
            title="Flytta upp i toppmenyn"
            className="w-6 h-6 flex items-center justify-center text-skin-ink hover:bg-skin-border disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5l-7 7h4v7h6v-7h4z" fill="currentColor" />
            </svg>
          </button>
          <button
            type="button"
            disabled={navIndex === navCount - 1 || busy}
            onClick={() => void swapWith(nextNavSlug, nextNavOrder, myOrder)}
            aria-label={`Flytta ${title} nedåt i toppmenyn`}
            title="Flytta ner i toppmenyn"
            className="w-6 h-6 flex items-center justify-center text-skin-ink hover:bg-skin-border disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19l7-7h-4V5h-6v7H5z" fill="currentColor" />
            </svg>
          </button>
          <span className="px-1.5 text-[10px] font-mono text-skin-muted">#{navIndex + 1}</span>
        </div>
      )}

      <button
        type="button"
        role="switch"
        aria-checked={inNav}
        aria-label={`${inNav ? "Dölj" : "Visa"} i toppmeny`}
        onClick={toggle}
        disabled={busy}
        className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-skin-muted hover:text-skin-ink transition"
        title={inNav ? "Klicka för att dölja från toppmenyn" : "Klicka för att visa i toppmenyn"}
      >
        <span
          className={`relative w-7 h-4 rounded-full transition ${inNav ? "bg-skin-ink" : "bg-skin-border"} ${busy ? "opacity-60" : ""}`}
        >
          <span
            className={`absolute top-0.5 w-3 h-3 rounded-full bg-skin-cream transition ${inNav ? "left-[14px]" : "left-0.5"}`}
          />
        </span>
        <span className={inNav ? "text-skin-ink" : ""}>meny</span>
      </button>
      <span className="text-[11px] text-skin-muted font-mono">/{slug}</span>
    </li>
  );
}
