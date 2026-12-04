"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface Props {
  table: "projects" | "groups";
  rowId: string;
  initial: string;
  canEdit: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Inline-redigerbar ingresstext (det summary-fältet som visas under rubriken
 * på projekt- och gruppsidor).
 */
export function EditableSummary({
  table,
  rowId,
  initial,
  canEdit,
  placeholder = "Lägg till en kort ingresstext …",
  className,
}: Props) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ref.current) ref.current.textContent = initial;
  }, [initial]);

  if (!canEdit) {
    if (!initial) return null;
    return <p className={className}>{initial}</p>;
  }

  async function save() {
    if (!ref.current || !dirty) return;
    const text = (ref.current.textContent ?? "").trim();
    setSaving(true);
    const supabase = createClient();
    await supabase.from(table).update({ summary: text }).eq("id", rowId);
    setSaving(false);
    setDirty(false);
  }

  return (
    <div className="relative group" data-editable="true">
      <p
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={() => setDirty(true)}
        onBlur={() => void save()}
        className={`${className ?? ""} focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-skin-muted empty:before:italic`}
      />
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
