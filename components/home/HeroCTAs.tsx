"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { newId, type Block, type ButtonBlock } from "@/lib/cms/blocks";

interface Props {
  pageId: string;
  /** Alla blocks från sidan — vi filtrerar fram id:n som matchar hero-cta-* */
  allBlocks: Block[];
  canEdit: boolean;
  textColor: string;
}

/**
 * Rubrikrutans call-to-action-knappar.
 * Bygger på vanliga button-blocks med id:n hero-cta-1, hero-cta-2, …
 * som sparas i samma pages.blocks-kolumn som övrigt innehåll.
 */
export function HeroCTAs({ pageId, allBlocks, canEdit, textColor }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);

  const ctaBlocks = allBlocks.filter(
    (b): b is ButtonBlock => b.type === "button" && /^hero-cta-/.test(b.id),
  );

  async function saveBlocks(next: Block[]) {
    const supabase = createClient();
    await supabase.from("pages").update({ blocks: next }).eq("id", pageId);
    startTransition(() => router.refresh());
  }

  function patchCta(id: string, patch: Partial<ButtonBlock>) {
    const next = allBlocks.map((b) =>
      b.id === id && b.type === "button" ? { ...b, ...patch } : b,
    );
    void saveBlocks(next);
  }

  function removeCta(id: string) {
    const next = allBlocks.filter((b) => b.id !== id);
    setEditingId(null);
    void saveBlocks(next);
  }

  function addCta() {
    const nextNum = ctaBlocks.length + 1;
    const id = `hero-cta-${nextNum}-${newId("btn")}`;
    const isPrimary = ctaBlocks.length === 0;
    const newBlock: ButtonBlock = {
      id,
      type: "button",
      text: isPrimary ? "Bli medlem" : "Läs mer →",
      href: isPrimary ? "/bli-medlem" : "/",
      variant: isPrimary ? "primary" : "secondary",
    };
    void saveBlocks([...allBlocks, newBlock]);
  }

  // Ingen CTA alls och icke-admin → ingenting
  if (ctaBlocks.length === 0 && !canEdit) return null;

  return (
    <div className="mt-4 hidden md:flex items-center gap-3 flex-wrap">
      {ctaBlocks.map((b, idx) => {
        const isEditing = editingId === b.id;
        if (isEditing) {
          return (
            <CtaEditor
              key={b.id}
              block={b}
              onSave={(patch) => { patchCta(b.id, patch); setEditingId(null); }}
              onCancel={() => setEditingId(null)}
              onDelete={() => removeCta(b.id)}
            />
          );
        }
        const primary = idx === 0;
        return (
          <span key={b.id} className="relative group inline-flex items-center">
            <Link
              href={b.href}
              className={
                primary
                  ? "site-btn"
                  : "text-[14px] font-semibold no-underline"
              }
              style={primary ? undefined : { color: textColor }}
            >
              {b.text}
            </Link>
            {canEdit && (
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); setEditingId(b.id); }}
                aria-label="Redigera knapp"
                title="Redigera knapp"
                className="ml-1 w-6 h-6 rounded-full bg-skin-ink/80 text-skin-cream opacity-0 group-hover:opacity-100 transition flex items-center justify-center"
              >
                <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </span>
        );
      })}
      {canEdit && ctaBlocks.length < 4 && (
        <button
          type="button"
          onClick={addCta}
          disabled={isPending}
          className="px-3 py-2 text-[12px] font-semibold border border-dashed border-current rounded-full opacity-70 hover:opacity-100 transition"
          style={{ color: textColor }}
        >
          + Knapp
        </button>
      )}
    </div>
  );
}

function CtaEditor({
  block, onSave, onCancel, onDelete,
}: {
  block: ButtonBlock;
  onSave: (patch: Partial<ButtonBlock>) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [text, setText] = useState(block.text);
  const [href, setHref] = useState(block.href);
  return (
    <div className="inline-flex items-center gap-1.5 bg-skin-cream border border-skin-ink rounded-full px-2 py-1 shadow-md">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Text"
        autoFocus
        className="px-2 py-1 bg-white rounded text-[13px] text-skin-ink outline-none w-32"
      />
      <input
        type="text"
        value={href}
        onChange={(e) => setHref(e.target.value)}
        placeholder="/länk eller https://..."
        className="px-2 py-1 bg-white rounded text-[13px] text-skin-ink outline-none w-48"
      />
      <button
        type="button"
        onClick={() => onSave({ text: text.trim() || "Knapp", href: href.trim() || "/" })}
        className="px-2.5 py-1 bg-skin-ink text-skin-cream rounded text-[12px] font-semibold"
      >
        Spara
      </button>
      <button type="button" onClick={onCancel} className="px-2 text-[12px] text-skin-muted">
        Avbryt
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Ta bort"
        className="w-6 h-6 rounded-full bg-skin-ink/10 text-skin-ink flex items-center justify-center text-[14px]"
      >
        ×
      </button>
    </div>
  );
}
