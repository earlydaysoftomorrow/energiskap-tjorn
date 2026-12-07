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
  navIndex: number;
  navCount: number;
  prevNavSlug: string | null;
  prevNavOrder: number | null;
  nextNavSlug: string | null;
  nextNavOrder: number | null;
}

/**
 * En rad i admin-sidlistan med inline-redigering av titel/slug och snabb
 * toggle för toppmenyn + reorder-pilar.
 */
export function PageListRow({
  slug: initialSlug, title: initialTitle, visibility,
  inNav: initialInNav, navOrder, navIndex, navCount,
  prevNavSlug, prevNavOrder, nextNavSlug, nextNavOrder,
}: Props) {
  const router = useRouter();
  const [slug, setSlug] = useState(initialSlug);
  const [title, setTitle] = useState(initialTitle);
  const [inNav, setInNav] = useState(initialInNav);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(initialTitle);
  const [editSlug, setEditSlug] = useState(initialSlug);
  const [error, setError] = useState<string | null>(null);

  async function toggleInNav() {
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
    const a = myOrder ?? navIndex;
    const b = otherOrder ?? 0;
    await Promise.all([
      supabase.from("pages").update({ nav_order: b }).eq("slug", slug),
      supabase.from("pages").update({ nav_order: a }).eq("slug", otherSlug),
    ]);
    setBusy(false);
    router.refresh();
  }

  async function saveEdits() {
    const newTitle = editTitle.trim();
    const newSlug = editSlug.trim().replace(/^\/+|\/+$/g, "");
    if (!newTitle) { setError("Rubrik krävs."); return; }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(newSlug)) {
      setError("Slug får bara innehålla små bokstäver, siffror och bindestreck.");
      return;
    }
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const patch: { title: string; slug?: string } = { title: newTitle };
    if (newSlug !== slug) patch.slug = newSlug;
    const { error: upErr } = await supabase.from("pages").update(patch).eq("slug", slug);
    setBusy(false);
    if (upErr) {
      setError(upErr.message);
      return;
    }
    setTitle(newTitle);
    if (newSlug !== slug) setSlug(newSlug);
    setEditing(false);
    router.refresh();
  }

  function cancelEdits() {
    setEditTitle(title);
    setEditSlug(slug);
    setError(null);
    setEditing(false);
  }

  const myOrder = navOrder;

  if (editing) {
    return (
      <li className="py-3 bg-skin-cream rounded-lg my-1 px-3 border border-skin-ink">
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold text-skin-muted uppercase tracking-[0.06em]">
              Rubrik
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="px-3 py-2 rounded-md border border-skin-border bg-white text-[14px]"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold text-skin-muted uppercase tracking-[0.06em]">
              Slug (webbadress) <span className="font-mono text-skin-ink">/{editSlug}</span>
            </label>
            <input
              type="text"
              value={editSlug}
              onChange={(e) => setEditSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
              className="px-3 py-2 rounded-md border border-skin-border bg-white text-[13px] font-mono"
              placeholder="t.ex. om-foreningen"
            />
            <span className="text-[10.5px] text-skin-muted">
              OBS: ändrar du slug slutar gamla länkar att fungera. Bara små bokstäver, siffror och bindestreck.
            </span>
          </div>
          {error && (
            <div className="text-[12px] text-[#C76A3F] bg-[#C76A3F]/10 border border-[#C76A3F]/30 rounded px-2 py-1">
              {error}
            </div>
          )}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={cancelEdits}
              className="px-3 py-1.5 text-[12px] font-semibold text-skin-muted hover:text-skin-ink"
              disabled={busy}
            >
              Avbryt
            </button>
            <button
              type="button"
              onClick={saveEdits}
              className="px-3.5 py-1.5 bg-skin-ink text-skin-cream rounded-full text-[12px] font-semibold disabled:opacity-60"
              disabled={busy}
            >
              {busy ? "Sparar …" : "Spara"}
            </button>
          </div>
        </div>
      </li>
    );
  }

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
        onClick={toggleInNav}
        disabled={busy}
        className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-skin-muted hover:text-skin-ink transition"
        title={inNav ? "Klicka för att dölja från toppmenyn" : "Klicka för att visa i toppmenyn"}
      >
        <span className={`relative w-7 h-4 rounded-full transition ${inNav ? "bg-skin-ink" : "bg-skin-border"} ${busy ? "opacity-60" : ""}`}>
          <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-skin-cream transition ${inNav ? "left-[14px]" : "left-0.5"}`} />
        </span>
        <span className={inNav ? "text-skin-ink" : ""}>meny</span>
      </button>

      <button
        type="button"
        onClick={() => { setEditTitle(title); setEditSlug(slug); setEditing(true); }}
        aria-label={`Redigera ${title}`}
        title="Redigera rubrik och slug"
        className="w-7 h-7 rounded-full bg-skin-cream border border-skin-border flex items-center justify-center text-skin-muted hover:text-skin-ink hover:border-skin-ink"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
        </svg>
      </button>

      <span className="text-[11px] text-skin-muted font-mono">/{slug}</span>
    </li>
  );
}
