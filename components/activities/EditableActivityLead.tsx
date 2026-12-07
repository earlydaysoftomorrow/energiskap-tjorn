"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeInlineHtml, stripTagsServerSide } from "@/lib/cms/sanitizeHtml";

interface Props {
  activityId: string;
  field: "lead" | "description";
  initial: string;
  canEdit: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Inline-redigering av aktivitets-lead eller beskrivning med rich-text toolbar
 * (B/I/U/länk). Backward-compat: plain-text med \n hanteras via konvertering.
 */
export function EditableActivityLead({
  activityId, field, initial, canEdit, placeholder, className,
}: Props) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.innerHTML = toHtml(initial);
  }, [initial]);

  if (!canEdit) {
    if (!initial) return null;
    const isPlain = !/[<>]/.test(initial);
    return (
      <p
        className={`${className ?? ""} ${isPlain ? "whitespace-pre-wrap" : "[&_a]:underline [&_a]:text-skin-sea"}`}
        dangerouslySetInnerHTML={{ __html: isPlain ? escapeHtml(initial) : stripTagsServerSide(initial) }}
      />
    );
  }

  async function save() {
    if (!ref.current || !dirty) return;
    const html = sanitizeInlineHtml(ref.current.innerHTML).trim();
    setSaving(true);
    const supabase = createClient();
    await supabase.from("activities").update({ [field]: html }).eq("id", activityId);
    setSaving(false);
    setDirty(false);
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
    // Normalisera: om startContainer är själva <p>-elementet,
    // flytta in i en text-nod så execCommand inte misslyckas.
    normalizeRange();
  }
  function normalizeRange() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !ref.current) return;
    const range = sel.getRangeAt(0);
    const root = ref.current;

    function firstText(node: Node): Text | null {
      if (node.nodeType === Node.TEXT_NODE) return node as Text;
      for (let i = 0; i < node.childNodes.length; i++) {
        const t = firstText(node.childNodes[i]);
        if (t) return t;
      }
      return null;
    }
    function lastText(node: Node): Text | null {
      if (node.nodeType === Node.TEXT_NODE) return node as Text;
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        const t = lastText(node.childNodes[i]);
        if (t) return t;
      }
      return null;
    }

    let changed = false;
    if (range.startContainer === root) {
      const target = range.startOffset === 0
        ? firstText(root)
        : lastText(root.childNodes[range.startOffset - 1]);
      if (target) {
        range.setStart(target, range.startOffset === 0 ? 0 : target.length);
        changed = true;
      }
    }
    if (range.endContainer === root) {
      const target = range.endOffset === 0
        ? firstText(root)
        : lastText(root.childNodes[range.endOffset - 1]);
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

  // Global selection-change lyssnare för robusthet.
  useEffect(() => {
    if (!focused) return;
    function onSelChange() {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && ref.current?.contains(sel.anchorNode)) {
        savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      }
    }
    document.addEventListener("selectionchange", onSelChange);
    return () => document.removeEventListener("selectionchange", onSelChange);
  }, [focused]);
  function exec(cmd: "bold" | "italic" | "underline") {
    restoreSelection();
    document.execCommand(cmd, false);
    setDirty(true);
    ref.current?.focus();
  }
  function applyLink(url: string) {
    const trimmed = url.trim();
    setShowLinkInput(false);
    if (!trimmed) return;
    restoreSelection();
    document.execCommand("createLink", false, trimmed);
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
    <div className="relative group" data-editable="true">
      <p
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={() => setDirty(true)}
        onFocus={() => setFocused(true)}
        onMouseUp={rememberSelection}
        onKeyUp={rememberSelection}
        onBlur={(e) => {
          void save();
          const next = (e as unknown as FocusEvent).relatedTarget as HTMLElement | null;
          if (!next || !next.closest("[data-rt-toolbar]")) {
            setFocused(false);
            setShowLinkInput(false);
          }
        }}
        className={`${className ?? ""} focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-skin-muted empty:before:italic [&_a]:underline [&_a]:text-skin-sea`}
      />
      {focused && (
        <div
          data-rt-toolbar="true"
          className="absolute -top-11 left-0 z-20 bg-skin-ink text-skin-cream rounded-full px-2 py-1 shadow-lg flex items-center gap-0.5"
          onMouseDown={(e) => e.preventDefault()}
        >
          <TBtn label="Fetstil" onClick={() => exec("bold")}><b>B</b></TBtn>
          <TBtn label="Kursiv" onClick={() => exec("italic")}><i>I</i></TBtn>
          <TBtn label="Understrykning" onClick={() => exec("underline")}><u>U</u></TBtn>
          <TBtn label="Länk" onClick={() => { rememberSelection(); setLinkUrl("https://"); setShowLinkInput(true); }}>🔗</TBtn>
          <TBtn label="Ta bort länk" onClick={removeLink}>⨯</TBtn>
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
              <button type="button" onClick={() => applyLink(linkUrl)}
                className="px-2.5 py-1 bg-skin-accent text-skin-ink rounded text-sm font-semibold">OK</button>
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
    </div>
  );
}

function TBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="min-w-[26px] h-6 px-1.5 rounded-full hover:bg-skin-cream hover:text-skin-ink transition text-sm font-serif"
    >
      {children}
    </button>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function toHtml(raw: string): string {
  if (!raw) return "";
  if (/[<>]/.test(raw)) return raw;
  return escapeHtml(raw).replace(/\n/g, "<br>");
}
