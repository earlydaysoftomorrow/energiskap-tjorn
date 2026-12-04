"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/å/g, "a")
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function NewPageForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [lead, setLead] = useState("");
  const [inNav, setInNav] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!touched) setSlug(slugify(title));
  }, [title, touched]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !slug.trim()) {
      setError("Fyll i titel och slug.");
      return;
    }
    setBusy(true);
    setError(null);

    const blocks = lead.trim()
      ? [{ id: `b-${Date.now()}-1`, type: "paragraph", text: lead.trim() }]
      : [];

    const supabase = createClient();
    const { error: insertError } = await supabase.from("pages").insert({
      slug: slug.trim(),
      title: title.trim(),
      blocks,
      in_nav: inNav,
    });

    if (insertError) {
      setError(insertError.message);
      setBusy(false);
      return;
    }

    setBusy(false);
    router.push(`/tjorn/${slug.trim()}`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 bg-skin-surface border border-skin-border p-6 rounded-[18px]">
      <label className="block">
        <span className="text-xs font-semibold text-skin-ink">Titel</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-skin-ink">
          URL-slug · /tjorn/<b>{slug || "…"}</b>
        </span>
        <input
          type="text"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setTouched(true);
          }}
          required
          className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-skin-ink">Ingresstext (valfritt)</span>
        <textarea
          value={lead}
          onChange={(e) => setLead(e.target.value)}
          rows={3}
          placeholder="En kort inledande text. Du kan redigera och lägga till mer sen."
          className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40 resize-y"
        />
      </label>

      <label className="flex items-start gap-3 py-2 border-t border-skin-border pt-4">
        <input
          type="checkbox"
          checked={inNav}
          onChange={(e) => setInNav(e.target.checked)}
          className="mt-1"
        />
        <span>
          <span className="block text-[13px] font-semibold text-skin-ink">
            Visa i toppmenyn
          </span>
          <span className="block text-[11.5px] text-skin-muted">
            Avmarkera om sidan bara ska nås via direktlänk. Du kan ändra detta senare.
          </span>
        </span>
      </label>

      {error && (
        <div role="alert" className="text-sm text-[#C76A3F] bg-[#C76A3F]/10 border border-[#C76A3F]/30 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button type="submit" disabled={busy} className="px-5 py-2.5 bg-skin-ink text-skin-cream rounded-full font-semibold disabled:opacity-60">
          {busy ? "Skapar …" : "Skapa sida"}
        </button>
      </div>
    </form>
  );
}
