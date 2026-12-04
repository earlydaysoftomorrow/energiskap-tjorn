"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Block, HeadingBlock, ParagraphBlock } from "@/lib/cms/blocks";

interface Props {
  pageId: string;
  block: HeadingBlock | ParagraphBlock;
  allBlocks: Block[];
  canEdit: boolean;
  as?: "h1" | "h2" | "h3" | "p" | "div";
  className?: string;
}

export function EditableText({
  pageId,
  block,
  allBlocks,
  canEdit,
  as,
  className,
}: Props) {
  const Tag =
    as ??
    (block.type === "heading"
      ? (`h${block.level}` as "h1" | "h2" | "h3")
      : "p");

  const ref = useRef<HTMLElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.textContent = block.text;
  }, [block.text]);

  if (!canEdit) {
    return <Tag className={className}>{block.text}</Tag>;
  }

  async function save() {
    if (!ref.current || !dirty) return;
    const newText = (ref.current.textContent ?? "").trim();
    if (newText === block.text) return;
    setSaving(true);

    const next: Block[] = allBlocks.map((b) =>
      b.id === block.id && (b.type === "heading" || b.type === "paragraph")
        ? { ...b, text: newText }
        : b,
    );

    const supabase = createClient();
    const { error } = await supabase
      .from("pages")
      .update({ blocks: next })
      .eq("id", pageId);

    setSaving(false);
    setDirty(false);
    if (error) {
      console.error("[EditableText] save failed", error);
    }
  }

  return (
    <span
      data-editable="true"
      className="relative inline-block w-full group"
    >
      <Tag
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ref={ref as any}
        contentEditable
        suppressContentEditableWarning
        onInput={() => setDirty(true)}
        onBlur={save}
        className={`${className ?? ""} focus:outline-none`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-2 w-5 h-5 rounded-full bg-skin-accent border-[1.5px] border-skin-ink opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 transition flex items-center justify-center"
      >
        {saving ? (
          <span className="block w-2 h-2 rounded-full bg-skin-ink animate-pulse" />
        ) : (
          <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 20l4-1 10-10-3-3L5 16l-1 4z"
              stroke="#142028"
              strokeWidth="2"
              fill="none"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    </span>
  );
}
