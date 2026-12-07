"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface Props {
  postId: string;
  initialTitle: string | null;
  initialBody: string;
  canEdit: boolean;
}

/**
 * Inline-redigering av titel + body på en inläggs-detaljsida.
 * Enkel — contentEditable, sparar textContent vid blur.
 */
export function EditablePostContent({ postId, initialTitle, initialBody, canEdit }: Props) {
  const router = useRouter();
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingBody, setSavingBody] = useState(false);

  async function saveTitle() {
    if (!titleRef.current) return;
    const val = (titleRef.current.textContent ?? "").trim();
    if (val === (initialTitle ?? "")) return;
    setSavingTitle(true);
    const supabase = createClient();
    await supabase.from("posts").update({ title: val || null }).eq("id", postId);
    setSavingTitle(false);
    router.refresh();
  }

  async function saveBody() {
    if (!bodyRef.current) return;
    const val = (bodyRef.current.textContent ?? "").trim();
    if (val === initialBody) return;
    setSavingBody(true);
    const supabase = createClient();
    await supabase.from("posts").update({ body: val }).eq("id", postId);
    setSavingBody(false);
    router.refresh();
  }

  if (!canEdit) {
    return (
      <>
        {initialTitle && (
          <h1 className="font-serif text-3xl md:text-4xl font-semibold text-skin-ink -tracking-[0.4px] leading-[1.15]">
            {initialTitle}
          </h1>
        )}
        <div className="mt-5 text-[16px] md:text-[17px] leading-[1.65] text-skin-ink whitespace-pre-wrap">
          {initialBody}
        </div>
      </>
    );
  }

  return (
    <div>
      <h1
        ref={titleRef}
        contentEditable
        suppressContentEditableWarning
        onBlur={() => void saveTitle()}
        className="font-serif text-3xl md:text-4xl font-semibold text-skin-ink -tracking-[0.4px] leading-[1.15] focus:outline-none focus:bg-skin-cream rounded px-1 -mx-1"
        data-placeholder="Rubrik (valfritt)"
      >
        {initialTitle ?? ""}
      </h1>
      {savingTitle && <span className="text-[10px] text-skin-muted">sparar titel …</span>}
      <div
        ref={bodyRef}
        contentEditable
        suppressContentEditableWarning
        onBlur={() => void saveBody()}
        className="mt-5 text-[16px] md:text-[17px] leading-[1.65] text-skin-ink whitespace-pre-wrap focus:outline-none focus:bg-skin-cream/50 rounded px-1 -mx-1 min-h-[120px]"
      >
        {initialBody}
      </div>
      {savingBody && <span className="text-[10px] text-skin-muted">sparar text …</span>}
    </div>
  );
}
