"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { RichTextInput } from "@/components/cms/RichTextInput";
import { stripTagsServerSide } from "@/lib/cms/sanitizeHtml";

interface Props {
  postId: string;
  initialTitle: string | null;
  initialBody: string;
  canEdit: boolean;
}

/**
 * Inline-redigering av titel + body på en inläggs-detaljsida.
 * Rubriken redigeras som enradig fetstil/kursiv-text (kort).
 * Brödtexten redigeras med full rich-text (B/I/U/länk).
 *
 * Backward-compat: äldre posts med plain-text body och \n-radbrytningar
 * konverteras vid edit-start till <br>-separerad HTML. Vid display renderas
 * innehållet som HTML; plain-text utan taggar flyter som en paragraf
 * med whitespace-pre-wrap så gamla \n fortfarande ser ut som radbrytningar.
 */
export function EditablePostContent({ postId, initialTitle, initialBody, canEdit }: Props) {
  const router = useRouter();
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const [title, setTitle] = useState(initialTitle ?? "");
  const [body, setBody] = useState(toEditableHtml(initialBody));
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingBody, setSavingBody] = useState(false);

  async function saveTitle(next: string) {
    const val = next.trim();
    if (val === (initialTitle ?? "")) return;
    setSavingTitle(true);
    const supabase = createClient();
    await supabase.from("posts").update({ title: val || null }).eq("id", postId);
    setSavingTitle(false);
    router.refresh();
  }

  async function saveBody(nextHtml: string) {
    const val = nextHtml.trim();
    if (val === initialBody) return;
    setSavingBody(true);
    const supabase = createClient();
    await supabase.from("posts").update({ body: val }).eq("id", postId);
    setSavingBody(false);
    router.refresh();
  }

  if (!canEdit) {
    // Säker HTML + behåll \n i plain text via whitespace-pre-wrap när det är plain
    const isPlain = !/[<>]/.test(initialBody);
    return (
      <>
        {initialTitle && (
          <h1 className="font-serif text-3xl md:text-4xl font-semibold text-skin-ink -tracking-[0.4px] leading-[1.15]">
            {initialTitle}
          </h1>
        )}
        <div
          className={`mt-5 text-[16px] md:text-[17px] leading-[1.65] text-skin-ink ${
            isPlain ? "whitespace-pre-wrap" : "[&_a]:underline [&_a]:text-skin-sea"
          }`}
          dangerouslySetInnerHTML={{ __html: isPlain ? escapeHtml(initialBody) : stripTagsServerSide(initialBody) }}
        />
      </>
    );
  }

  return (
    <div>
      <h1
        ref={titleRef}
        contentEditable
        suppressContentEditableWarning
        onBlur={() => void saveTitle((titleRef.current?.textContent ?? "").trim())}
        onInput={(e) => setTitle((e.currentTarget.textContent ?? "").trim())}
        className="font-serif text-3xl md:text-4xl font-semibold text-skin-ink -tracking-[0.4px] leading-[1.15] focus:outline-none focus:bg-skin-cream rounded px-1 -mx-1 min-h-[1.5em]"
        data-placeholder="Rubrik (valfritt)"
      >
        {initialTitle ?? ""}
      </h1>
      {savingTitle && <span className="text-[10px] text-skin-muted">sparar titel …</span>}
      <span className="text-[10px] text-skin-muted">{title ? "" : "Lämna tom för att inte visa rubrik."}</span>

      <div className="mt-5">
        <RichTextInput
          value={body}
          onChange={(h) => { setBody(h); void saveBody(h); }}
          placeholder="Skriv ditt inlägg …"
        />
      </div>
      {savingBody && <span className="text-[10px] text-skin-muted">sparar text …</span>}
    </div>
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Konvertera eventuell plain-text body till HTML så RichTextInput kan börja från den. */
function toEditableHtml(body: string): string {
  if (/[<>]/.test(body)) return body; // redan HTML
  return escapeHtml(body).replace(/\n/g, "<br>");
}
