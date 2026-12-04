"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Block } from "@/lib/cms/blocks";

interface Props {
  projectId: string;
  initialBlocks: Block[];
  canEdit: boolean;
}

/**
 * Enkel block-redigerare: visar texten som en vanlig artikel, med möjligheten
 * för admin att redigera samtliga heading/paragraph-block i textarea och
 * spara med en knapp. (Avsiktligt enklare än inline-editorn — lämpar sig
 * för projekt­brödtext som kan vara flera stycken.)
 */
export function EditableProjectBody({ projectId, initialBlocks, canEdit }: Props) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const [editingMode, setEditingMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  function blocksToMarkdown(bs: Block[]): string {
    return bs
      .map((b) => {
        if (b.type === "heading") return `${"#".repeat(b.level)} ${b.text}`;
        if (b.type === "paragraph") return b.text;
        return "";
      })
      .filter(Boolean)
      .join("\n\n");
  }

  function markdownToBlocks(md: string): Block[] {
    const chunks = md.split(/\n{2,}/).map((c) => c.trim()).filter(Boolean);
    return chunks.map((chunk, i) => {
      const heading = chunk.match(/^(#{1,3})\s+(.*)$/);
      if (heading) {
        const level = Math.min(3, Math.max(1, heading[1].length)) as 1 | 2 | 3;
        return {
          id: `b-${Date.now()}-${i}`,
          type: "heading",
          level,
          text: heading[2].trim(),
        };
      }
      return {
        id: `b-${Date.now()}-${i}`,
        type: "paragraph",
        text: chunk,
      };
    });
  }

  async function save() {
    if (!textRef.current) return;
    setBusy(true);
    const newBlocks = markdownToBlocks(textRef.current.value);
    const supabase = createClient();
    await supabase.from("projects").update({ body_blocks: newBlocks }).eq("id", projectId);
    setBlocks(newBlocks);
    setBusy(false);
    setEditingMode(false);
    router.refresh();
  }

  if (editingMode) {
    return (
      <div className="mt-8">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-semibold text-skin-ink">Redigerar brödtext</span>
          <span className="text-xs text-skin-muted">
            · Markdown-style: # rubrik, ## underrubrik, blank rad för nytt stycke
          </span>
        </div>
        <textarea
          ref={textRef}
          defaultValue={blocksToMarkdown(blocks)}
          rows={16}
          className="w-full px-4 py-3 rounded-xl border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40 font-serif text-[17px] leading-[1.6] resize-y"
        />
        <div className="mt-3 flex gap-2 justify-end">
          <button
            onClick={() => setEditingMode(false)}
            className="px-4 py-2.5 text-skin-ink rounded-full font-semibold"
          >
            Avbryt
          </button>
          <button
            onClick={save}
            disabled={busy}
            className="px-5 py-2.5 bg-skin-ink text-skin-cream rounded-full font-semibold disabled:opacity-60"
          >
            {busy ? "Sparar …" : "Spara"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <article className="mt-10">
      {blocks.length === 0 && canEdit && (
        <div className="text-skin-muted italic">
          Inget skrivet än — klicka på »Redigera brödtext« nedan.
        </div>
      )}
      {blocks.map((b) => {
        if (b.type === "heading") {
          const cls =
            b.level === 1
              ? "font-serif text-3xl font-semibold text-skin-ink mt-10 first:mt-0"
              : b.level === 2
                ? "font-serif text-2xl font-semibold text-skin-ink mt-8"
                : "font-serif text-xl font-semibold text-skin-ink mt-6";
          if (b.level === 1) return <h1 key={b.id} className={cls}>{b.text}</h1>;
          if (b.level === 2) return <h2 key={b.id} className={cls}>{b.text}</h2>;
          return <h3 key={b.id} className={cls}>{b.text}</h3>;
        }
        if (b.type === "paragraph") {
          return (
            <p key={b.id} className="mt-4 text-[17px] leading-[1.6] text-skin-ink">
              {b.text}
            </p>
          );
        }
        return null;
      })}
      {canEdit && (
        <div className="mt-8">
          <button
            onClick={() => setEditingMode(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-skin-ink rounded-full text-sm font-semibold text-skin-ink"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M4 20l4-1 10-10-3-3L5 16l-1 4z"
                stroke="#142028"
                strokeWidth="2"
                fill="none"
                strokeLinejoin="round"
              />
            </svg>
            Redigera brödtext
          </button>
        </div>
      )}
    </article>
  );
}
