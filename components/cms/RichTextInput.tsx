"use client";

import { useEffect, useRef, useState } from "react";
import { sanitizeInlineHtml } from "@/lib/cms/sanitizeHtml";

interface Props {
  value: string;
  onChange: (next: string) => void;
  className?: string;
  placeholder?: string;
  singleLine?: boolean;
  /** Visuella variant: "input" (en rad, serif), "textarea" (flera rader) */
  variant?: "input" | "textarea";
}

/**
 * Återanvändbart rich-text-fält med flytande toolbar.
 * Stöder B/I/U/länk via document.execCommand och sanerar vid save.
 * Används i BlockForm (heading/paragraph), EditablePostContent och andra
 * textredigerare — ger samma formateringsupplevelse överallt.
 */
export function RichTextInput({
  value, onChange, className, placeholder, singleLine = false, variant = "textarea",
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const savedRangeRef = useRef<Range | null>(null);

  // Synka inledningsvärde + externa ändringar — men bara när vi inte har fokus
  // (annars bryter vi det inmatade innehållet mitt i).
  useEffect(() => {
    if (!ref.current) return;
    if (document.activeElement === ref.current) return;
    if (ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
  }, [value]);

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
    // Normalisera: om startContainer eller endContainer är själva
    // contentEditable-elementet (istället för en text-nod), flytta
    // positionen in i närmaste text-nod. Annars kan execCommand("bold")
    // misslyckas när markeringen startar på position 0.
    normalizeRangeToTextNodes();
  }
  function normalizeRangeToTextNodes() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !ref.current) return;
    const range = sel.getRangeAt(0);
    const root = ref.current;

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

  // Lyssna på globala selection-ändringar medan vi är fokuserade —
  // mer robust än mouseUp/keyUp eftersom det fångar även touch-dragningar
  // och programmatiska selection-ändringar.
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

  function commit() {
    if (!ref.current) return;
    const html = sanitizeInlineHtml(ref.current.innerHTML).trim();
    if (html !== value) onChange(html);
  }

  function exec(command: "bold" | "italic" | "underline") {
    restoreSelection();
    document.execCommand(command, false);
    rememberSelection();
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
    ref.current?.focus();
    // Sanitizern vid commit() lägger till target/rel automatiskt.
  }

  function removeLink() {
    restoreSelection();
    document.execCommand("unlink", false);
    ref.current?.focus();
  }

  const base =
    variant === "input"
      ? "w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white font-serif text-[22px] [&_a]:underline [&_a]:text-skin-sea"
      : "w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-[17px] leading-[1.6] min-h-[120px] [&_a]:underline [&_a]:text-skin-sea";

  return (
    <div className="relative">
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          commit();
          const next = (e as unknown as FocusEvent).relatedTarget as HTMLElement | null;
          if (!next || !next.closest("[data-rt-toolbar]")) {
            setFocused(false);
            setShowLinkInput(false);
          }
        }}
        onInput={() => { /* committed on blur */ }}
        onKeyDown={(e) => {
          if (singleLine && e.key === "Enter") {
            e.preventDefault();
            (e.currentTarget as HTMLElement).blur();
          }
        }}
        onMouseUp={rememberSelection}
        onKeyUp={rememberSelection}
        data-placeholder={placeholder}
        className={`${className ?? base} focus:outline-none focus:ring-2 focus:ring-skin-primary/30`}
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
          <TBtn label="Länk" onClick={openLinkInput}>🔗</TBtn>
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
    </div>
  );
}

function TBtn({
  children, onClick, label,
}: { children: React.ReactNode; onClick: () => void; label: string }) {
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
