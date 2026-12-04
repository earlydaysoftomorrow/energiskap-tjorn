"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ProjectStatus } from "@/lib/types/database";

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

interface Props {
  onClose: () => void;
  onCreated: (slug: string) => void;
}

export function NewProjectDialog({ onClose, onCreated }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [touched, setTouched] = useState(false);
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

    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    const { error: insertError } = await supabase.from("projects").insert({
      slug: slug.trim(),
      title: title.trim(),
      summary: summary.trim(),
      status,
      created_by: userData.user?.id,
    });

    if (insertError) {
      setError(insertError.message);
      setBusy(false);
      return;
    }

    setBusy(false);
    onCreated(slug.trim());
    router.refresh();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-skin-ink/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-6"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-lg bg-skin-cream border-2 border-skin-ink rounded-t-[24px] md:rounded-[24px] p-6 md:p-8 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
      >
        <h2 className="font-serif text-2xl font-semibold text-skin-ink">Nytt projekt</h2>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Titel</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">
            URL-slug <span className="text-skin-muted font-normal">· /tjorn/projekt/<b>{slug || "…"}</b></span>
          </span>
          <input
            type="text"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setTouched(true);
            }}
            required
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40 font-mono text-sm"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Kort beskrivning</span>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            placeholder="En mening eller två som syns på översikten."
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40 resize-y"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
          >
            <option value="planning">Planering</option>
            <option value="active">Pågår</option>
            <option value="paused">Paus</option>
            <option value="done">Avslutat</option>
          </select>
        </label>

        {error && (
          <div role="alert" className="text-sm text-[#C76A3F] bg-[#C76A3F]/10 border border-[#C76A3F]/30 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2.5 text-skin-ink rounded-full font-semibold">
            Avbryt
          </button>
          <button type="submit" disabled={busy} className="px-5 py-2.5 bg-skin-ink text-skin-cream rounded-full font-semibold disabled:opacity-60">
            {busy ? "Skapar …" : "Skapa projekt"}
          </button>
        </div>
      </form>
    </div>
  );
}
