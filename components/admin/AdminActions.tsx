"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Visibility } from "@/lib/cms/blocks";

type Table = "pages" | "projects" | "groups" | "activities" | "posts";

interface Props {
  table: Table;
  rowId: string;
  currentVisibility: Visibility;
  /** Baseras på vilken slug, titel eller fält som ska kopieras vid duplicering. */
  duplicate?: {
    slug: string | null;
    title: string;
    /** Fält som ska kopieras utöver slug + title (default: alla relevanta). */
  };
  /** Vart man navigerar efter radering. */
  afterDeleteHref?: string;
  /** Visas i raderings­bekräftelsen. */
  label: string;
}

const VISIBILITY_LABEL: Record<Visibility, string> = {
  visible: "Synlig",
  hidden: "Dold",
  archived: "Arkiverad",
};

const VISIBILITY_COLOR: Record<Visibility, string> = {
  visible: "bg-skin-forest text-skin-cream",
  hidden: "bg-skin-muted text-skin-cream",
  archived: "bg-skin-ink text-skin-cream",
};

export function AdminActions({
  table,
  rowId,
  currentVisibility,
  duplicate,
  afterDeleteHref,
  label,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>(currentVisibility);
  const [busy, setBusy] = useState(false);

  async function setVis(v: Visibility) {
    setVisibility(v);
    setBusy(true);
    const supabase = createClient();
    await supabase.from(table).update({ visibility: v }).eq("id", rowId);
    setBusy(false);
    router.refresh();
  }

  async function doDuplicate() {
    if (!duplicate) return;
    setBusy(true);
    const supabase = createClient();
    const { data: row } = await supabase.from(table).select("*").eq("id", rowId).single();
    if (!row) {
      setBusy(false);
      return;
    }
    const copy: Record<string, unknown> = { ...row };
    delete copy.id;
    delete copy.created_at;
    delete copy.updated_at;
    delete copy.activitypub_id;
    const base = duplicate.slug ?? duplicate.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    copy.slug = `${base}-kopia-${Date.now().toString(36)}`;
    copy.title = `${duplicate.title} (kopia)`;
    copy.visibility = "hidden";
    const { data: inserted, error } = await supabase.from(table).insert(copy).select("slug, id").single();
    setBusy(false);
    setOpen(false);
    if (error) {
      console.error("[AdminActions] duplicate failed", error);
      return;
    }
    const newSlug = (inserted as { slug?: string }).slug;
    if (newSlug) {
      if (table === "pages") router.push(`/tjorn/${newSlug}`);
      else if (table === "projects") router.push(`/tjorn/projekt/${newSlug}`);
      else if (table === "groups") router.push(`/tjorn/grupper/${newSlug}`);
      else if (table === "activities") router.push(`/tjorn/aktiviteter/${newSlug}`);
    } else {
      router.refresh();
    }
  }

  async function doDelete() {
    if (!window.confirm(`Radera "${label}" permanent? Det går inte att ångra.`)) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from(table).delete().eq("id", rowId);
    setBusy(false);
    setOpen(false);
    if (afterDeleteHref) router.push(afterDeleteHref);
    else router.refresh();
  }

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-skin-ink/90 text-skin-cream rounded-full text-[12px] font-semibold"
        aria-expanded={open}
      >
        <span className={`inline-block w-2 h-2 rounded-full ${VISIBILITY_COLOR[visibility]}`} aria-hidden="true" />
        {VISIBILITY_LABEL[visibility]}
        <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 mt-2 w-56 bg-white border border-skin-border rounded-[12px] p-1.5 shadow-lg z-50"
        >
          <MenuItem
            active={visibility === "visible"}
            onClick={() => void setVis("visible")}
            title="Synlig"
            blurb="Visas publikt"
          />
          <MenuItem
            active={visibility === "hidden"}
            onClick={() => void setVis("hidden")}
            title="Dold"
            blurb="Finns kvar men visas inte"
          />
          <MenuItem
            active={visibility === "archived"}
            onClick={() => void setVis("archived")}
            title="Arkiverad"
            blurb="Flyttas till arkivet"
          />
          <hr className="my-1.5 border-skin-border" />
          {duplicate && (
            <MenuItem onClick={doDuplicate} title="Duplicera" blurb="Skapa en kopia att utgå från" />
          )}
          <MenuItem onClick={doDelete} title="Radera" blurb="Tas bort permanent" danger />
          {busy && <div className="px-3 pb-2 text-[11px] text-skin-muted">Arbetar …</div>}
        </div>
      )}
    </div>
  );
}

function MenuItem({
  title,
  blurb,
  onClick,
  active,
  danger,
}: {
  title: string;
  blurb?: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-2.5 py-2 rounded-[8px] hover:bg-skin-cream ${
        active ? "bg-skin-cream" : ""
      }`}
    >
      <div className={`text-[13px] font-semibold ${danger ? "text-[#C76A3F]" : "text-skin-ink"}`}>
        {title}
      </div>
      {blurb && <div className="text-[11px] text-skin-muted">{blurb}</div>}
    </button>
  );
}
