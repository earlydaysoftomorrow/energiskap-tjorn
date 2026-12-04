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

interface Props {
  onClose: () => void;
}

export function NewActivityDialog({ onClose }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [lead, setLead] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!touched) setSlug(slugify(title));
  }, [title, touched]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !startsAt) {
      setError("Fyll i titel och start­tid.");
      return;
    }
    if (endsAt && new Date(endsAt).getTime() < new Date(startsAt).getTime()) {
      setError("Sluttiden kan inte vara före starttiden.");
      return;
    }
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();

    const finalSlug = slug.trim() || slugify(title);
    const uniqueSlug = finalSlug ? `${finalSlug}-${Date.now().toString(36)}` : null;

    const { error: insertError } = await supabase.from("activities").insert({
      slug: uniqueSlug,
      title: title.trim(),
      lead: lead.trim(),
      description: description.trim(),
      starts_at: new Date(startsAt).toISOString(),
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      location: location.trim() || null,
      created_by: userData.user?.id,
    });

    if (insertError) {
      setError(insertError.message);
      setBusy(false);
      return;
    }

    setBusy(false);
    onClose();
    if (uniqueSlug) router.push(`/tjorn/aktiviteter/${uniqueSlug}`);
    else router.refresh();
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
        <h2 className="font-serif text-2xl font-semibold text-skin-ink">Ny aktivitet</h2>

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
            URL-slug <span className="text-skin-muted font-normal">· /tjorn/aktiviteter/<b>{slug || "…"}</b></span>
          </span>
          <input
            type="text"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setTouched(true);
            }}
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold text-skin-ink">Startar</span>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              required
              className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-skin-ink">
              Slutar <span className="text-skin-muted font-normal">(valfritt)</span>
            </span>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Plats</span>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="T.ex. Pilane kulturhus"
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Ingresstext</span>
          <textarea
            value={lead}
            onChange={(e) => setLead(e.target.value)}
            rows={2}
            placeholder="En kort sammanfattning som syns i kalendern."
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40 resize-y"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Beskrivning</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40 resize-y"
          />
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
            {busy ? "Sparar …" : "Publicera"}
          </button>
        </div>
      </form>
    </div>
  );
}
