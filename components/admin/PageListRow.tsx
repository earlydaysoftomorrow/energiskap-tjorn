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
}

/**
 * En rad i admin-sidlistan med inline-toggle för toppmenyn.
 * Omedelbar feedback, sparar till databasen i bakgrunden.
 */
export function PageListRow({ slug, title, visibility, inNav: initialInNav }: Props) {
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
      setInNav(!next); // rollback
      console.error("[PageListRow] toggle in_nav failed:", error);
      return;
    }
    router.refresh();
  }

  return (
    <li className="py-2.5 flex items-center justify-between gap-3">
      <Link
        href={`/tjorn/${slug}`}
        className="text-skin-ink font-medium no-underline hover:underline flex-1 truncate"
      >
        {title}
      </Link>
      {visibility !== "visible" && (
        <span className="text-[11px] text-skin-muted">{visibility}</span>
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
          className={`relative w-7 h-4 rounded-full transition ${
            inNav ? "bg-skin-ink" : "bg-skin-border"
          } ${busy ? "opacity-60" : ""}`}
        >
          <span
            className={`absolute top-0.5 w-3 h-3 rounded-full bg-skin-cream transition ${
              inNav ? "left-[14px]" : "left-0.5"
            }`}
          />
        </span>
        <span className={inNav ? "text-skin-ink" : ""}>meny</span>
      </button>
      <span className="text-[11px] text-skin-muted font-mono">/{slug}</span>
    </li>
  );
}
