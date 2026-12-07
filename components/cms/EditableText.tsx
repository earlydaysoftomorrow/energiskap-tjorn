"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Block, HeadingBlock, ParagraphBlock } from "@/lib/cms/blocks";
import { sanitizeInlineHtml, stripTagsServerSide } from "@/lib/cms/sanitizeHtml";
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

/**
 * Inline text-editor med stöd för fetstil, kursiv, understrykning och länk.
 * Sparar sanerad HTML (vitlista: b/strong/i/em/u/a/br) i block.text.
 * För anonyma (canEdit=false) renderas HTML via dangerouslySetInnerHTML
 * efter server-side strip av onsäkra taggar/attribut.
 */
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
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.innerHTML = block.text;
  }, [block.text]);

  useEffect(() => {
    setColor(block.color);
  }, [block.color]);

  const style: CSSProperties = {};
  if (color) style.color = color;
  if (block.align) style.textAlign = block.align;

  if (!canEdit) {
    return (
      <Tag
        className={className}
        style={style}
        dangerouslySetInnerHTML={{ __html: stripTagsServerSide(block.text) }}
      />
    );
  }

  async function saveBlocks(next: Block[]) {
    const supabase = createClient();
    const payload = { [column]: next };
    await supabase.from(table).update(payload).eq("id", pageId);
  }

  async function saveTextIfDirty() {
    if (!ref.current || !dirty) return;
    const newHtml = sanitizeInlineHtml(ref.current.innerHTML).trim();
    if (newHtml === block.text) {
      setDirty(false);
      return;
    }
    setSaving(true);
    // Om blocket inte redan finns i allBlocks (t.ex. default hero-title/intro
    // som bara existerar i Hero.tsx tills första editeringen), appenda det.
    const exists = allBlocks.some((b) => b.id === block.id);
    const next: Block[] = exists
      ? allBlocks.map((b) =>
          b.id === block.id && (b.type === "heading" || b.type === "paragraph")
            ? { ...b, text: newHtml }
            : b,
        )
      : [...allBlocks, { ...block, text: newHtml }];
    await saveBlocks(next);
    setSaving(false);
    setDirty(false);
  }

  async function saveColor(next: string | undefined) {
    setColor(next);
    const exists = allBlocks.some((b) => b.id === block.id);
    const nextBlocks: Block[] = exists
      ? allBlocks.map((b) =>
          b.id === block.id && (b.type === "heading" || b.type === "paragraph")
            ? { ...b, color: next }
            : b,
        )
      : [...allBlocks, { ...block, color: next }];
    await saveBlocks(nextBlocks);
  }

  function rememberSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && ref.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreSelection() {
    const sel = window.getSelection();
    if (!sel || !savedRangeRef.current) return;
    sel.removeAllRanges();
    sel.addRange(savedRangeRef.current);
    normalizeRangeToTextNodes();
  }

  function normalizeRangeToTextNodes() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !ref.current) return;
    const range = sel.getRangeAt(0);
    const root = ref.current as unknown as Element;

    function firstTextNode(node: Node): Text | null {
      if (node.nodeType === Node.TEXT_NODE) return node as Text;
      for (let i = 0; i < node.childNodes.length; i++) {
        const t = firstTextNode(node.childNodes[i]);
        if (t) return t;
      }
      return null;
    }
    function lastTextNode(node: Node): Text | null {
      if (node.nodeType === Node.TEXT_NODE) return node as Text;
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        const t = lastTextNode(node.childNodes[i]);
        if (t) return t;
      }
      return null;
    }

    let changed = false;
    if (range.startContainer === root) {
      const target = range.startOffset === 0 ? firstTextNode(root)
        : (root.childNodes[Math.max(0, range.startOffset - 1)]
            ? lastTextNode(root.childNodes[range.startOffset - 1])
            : null);
      if (target) {
        range.setStart(target, range.startOffset === 0 ? 0 : target.length);
        changed = true;
      }
    }
    if (range.endContainer === root) {
      const target = range.endOffset === 0 ? firstTextNode(root)
        : (root.childNodes[Math.max(0, range.endOffset - 1)]
            ? lastTextNode(root.childNodes[range.endOffset - 1])
            : null);
      if (target) {
        range.setEnd(target, range.endOffset === 0 ? 0 : target.length);
        changed = true;
      }
    }
    if (changed) {
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }

  // Lyssna globalt medan vi är fokuserade — robustare än mouseUp/keyUp.
  useEffect(() => {
    if (!showToolbar) return;
    function onSelChange() {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && ref.current?.contains(sel.anchorNode)) {
        savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      }
    }
    document.addEventListener("selectionchange", onSelChange);
    return () => document.removeEventListener("selectionchange", onSelChange);
  }, [showToolbar]);

  function exec(command: "bold" | "italic" | "underline") {
    restoreSelection();
    document.execCommand(command, false);
    setDirty(true);
    ref.current?.focus();
  }

  function openLinkInput() {
    rememberSelection();
    setLinkUrl("https://");
    setShowLinkInput(true);
  }

  function applyLink(url: string) {
    const trimmed = url.trim();
    setShowLinkInput(false);
    if (!trimmed) return;
    restoreSelection();
    document.execCommand("createLink", false, trimmed);
    // execCommand doesn't set target; the sanitizer at save time adds target+rel.
    setDirty(true);
    ref.current?.focus();
  }

  function removeLink() {
    restoreSelection();
    document.execCommand("unlink", false);
    setDirty(true);
    ref.current?.focus();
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
        onMouseUp={rememberSelection}
        onKeyUp={rememberSelection}
        onBlur={(e) => {
          void saveTextIfDirty();
          const next = (e as unknown as FocusEvent).relatedTarget as HTMLElement | null;
          if (!next || !next.closest("[data-text-toolbar]")) {
            setShowToolbar(false);
            setShowLinkInput(false);
          }
        }}
        className={`${className ?? ""} focus:outline-none [&_a]:underline [&_a]:text-skin-sea`}
        style={style}
      />
      {showToolbar && (
        <div
          data-text-toolbar="true"
          className="absolute -top-14 left-0 z-20 bg-skin-ink text-skin-cream rounded-full px-2 py-1.5 shadow-lg flex items-center gap-1"
          onMouseDown={(e) => e.preventDefault()}
        >
          <ToolBtn label="Fetstil" title="Fetstil (Ctrl+B)" onClick={() => exec("bold")}>
            <b>B</b>
          </ToolBtn>
          <ToolBtn label="Kursiv" title="Kursiv (Ctrl+I)" onClick={() => exec("italic")}>
            <i>I</i>
          </ToolBtn>
          <ToolBtn label="Understrykning" title="Understrykning (Ctrl+U)" onClick={() => exec("underline")}>
            <u>U</u>
          </ToolBtn>
          <ToolBtn label="Länk" title="Lägg till länk" onClick={openLinkInput}>
            🔗
          </ToolBtn>
          <ToolBtn label="Ta bort länk" title="Ta bort länk" onClick={removeLink}>
            ⨯
          </ToolBtn>
          <span className="w-px h-5 bg-skin-cream/30 mx-1" />
          <div className="[&_*]:text-skin-cream [&_span]:text-skin-cream">
            <ColorPicker value={color} onChange={(c) => void saveColor(c)} label="Textfärg" />
          </div>
          {showLinkInput && (
            <div className="absolute top-full left-0 mt-2 bg-skin-ink text-skin-cream rounded-[12px] p-2 shadow-lg flex items-center gap-1">
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); applyLink(linkUrl); }
                  if (e.key === "Escape") { e.preventDefault(); setShowLinkInput(false); }
                }}
                placeholder="https://… eller /sökväg"
                autoFocus
                className="px-2 py-1 rounded bg-skin-cream text-skin-ink text-sm w-64 outline-none"
              />
              <button
                type="button"
                onClick={() => applyLink(linkUrl)}
                className="px-2.5 py-1 bg-skin-accent text-skin-ink rounded text-sm font-semibold"
              >
                OK
              </button>
            </div>
          )}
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
            <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="#142028" strokeWidth="2" fill="none" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </span>
  );
}

function ToolBtn({
  children, onClick, label, title,
}: { children: React.ReactNode; onClick: () => void; label: string; title: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="min-w-[28px] h-7 px-2 rounded-full hover:bg-skin-cream hover:text-skin-ink transition text-sm font-serif"
    >
      {children}
    </button>
  );
}
