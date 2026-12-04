"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Block, HeadingBlock, ParagraphBlock } from "@/lib/cms/blocks";
import { ColorPicker } from "./ColorPicker";

interface Props {
  pageId: string;
  table?: "pages" | "projects" | "groups";
  column?: "blocks" | "body_blocks";
  block: HeadingBlock | ParagraphBlock;
  allBlocks: Block[];
  canEdit: boolean;
  as?: "h1" | "h2" | "h3" | "p" | "div";
  className?: string;
}

export function EditableText({
  pageId,
  table = "pages",
  column = "blocks",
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
  const [showToolbar, setShowToolbar] = useState(false);
  const [color, setColor] = useState<string | undefined>(block.color);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.textContent = block.text;
  }, [block.text]);

  useEffect(() => {
    setColor(block.color);
  }, [block.color]);

  const style: CSSProperties = {};
  if (color) style.color = color;
  if (block.align) style.textAlign = block.align;

  if (!canEdit) {
    return (
      <Tag className={className} style={style}>
        {block.text}
      </Tag>
    );
  }

  async function saveBlocks(next: Block[]) {
    const supabase = createClient();
    const payload = { [column]: next };
    await supabase.from(table).update(payload).eq("id", pageId);
  }

  async function saveTextIfDirty() {
    if (!ref.current || !dirty) return;
    const newText = (ref.current.textContent ?? "").trim();
    if (newText === block.text) {
      setDirty(false);
      return;
    }
    setSaving(true);
    const next: Block[] = allBlocks.map((b) =>
      b.id === block.id && (b.type === "heading" || b.type === "paragraph")
        ? { ...b, text: newText }
        : b,
    );
    await saveBlocks(next);
    setSaving(false);
    setDirty(false);
  }

  async function saveColor(next: string | undefined) {
    setColor(next);
    const nextBlocks: Block[] = allBlocks.map((b) =>
      b.id === block.id && (b.type === "heading" || b.type === "paragraph")
        ? { ...b, color: next }
        : b,
    );
    await saveBlocks(nextBlocks);
  }

  return (
    <span data-editable="true" className="relative inline-block w-full group">
      <Tag
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ref={ref as any}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setShowToolbar(true)}
        onInput={() => setDirty(true)}
        onBlur={(e) => {
          void saveTextIfDirty();
          // Keep toolbar open if focus is moving into it
          const next = (e as unknown as FocusEvent).relatedTarget as HTMLElement | null;
          if (!next || !next.closest("[data-text-toolbar]")) {
            setShowToolbar(false);
          }
        }}
        className={`${className ?? ""} focus:outline-none`}
        style={style}
      />
      {showToolbar && (
        <div
          data-text-toolbar="true"
          className="absolute -top-14 left-0 z-20 bg-skin-ink text-skin-cream rounded-full px-3 py-2 shadow-lg flex items-center gap-3"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="[&_*]:text-skin-cream [&_span]:text-skin-cream">
            <ColorPickerInverted value={color} onChange={(c) => void saveColor(c)} />
          </div>
        </div>
      )}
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

// Light version that renders on the dark floating toolbar (text inverted).
function ColorPickerInverted({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (c: string | undefined) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <ColorPicker value={value} onChange={onChange} label="Textfärg" />
    </div>
  );
}
