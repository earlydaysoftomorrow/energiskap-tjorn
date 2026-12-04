"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { PostKind } from "@/lib/types/database";

interface Props {
  onClose: () => void;
}

export function ComposePostDialog({ onClose }: Props) {
  const router = useRouter();
  const [kind, setKind] = useState<PostKind>("post");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      setError("Skriv något i inlägget.");
      return;
    }
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setError("Du är inte inloggad.");
      setBusy(false);
      return;
    }

    const { error: insertError } = await supabase.from("posts").insert({
      author_id: userData.user.id,
      kind,
      title: title.trim() || null,
      body: body.trim(),
    });

    if (insertError) {
      setError(insertError.message);
      setBusy(false);
      return;
    }

    setBusy(false);
    onClose();
    router.refresh();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compose-title"
      className="fixed inset-0 z-50 bg-skin-ink/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-6"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-xl bg-skin-cream border-2 border-skin-ink rounded-t-[24px] md:rounded-[24px] p-6 md:p-8 shadow-[0_20px_40px_rgba(20,32,40,0.3)] flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between">
          <h2 id="compose-title" className="font-serif text-2xl font-semibold text-skin-ink">
            Nytt inlägg
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng"
            className="w-9 h-9 rounded-full bg-skin-ink/10 hover:bg-skin-ink/20 flex items-center justify-center"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="#142028" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="flex gap-2 flex-wrap">
          {(
            [
              ["post", "Inlägg"],
              ["project_update", "Projekt­uppdatering"],
              ["group_update", "Grupp­uppdatering"],
              ["activity", "Aktivitet"],
            ] as [PostKind, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border ${
                kind === k
                  ? "bg-skin-ink text-skin-cream border-skin-ink"
                  : "bg-transparent text-skin-ink border-skin-border"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Rubrik (valfritt)</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="En kort rubrik, om det passar"
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-skin-ink">Text</span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Berätta vad som händer."
            rows={6}
            className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40 resize-y"
            required
          />
        </label>

        {error && (
          <div role="alert" className="text-sm text-[#C76A3F] bg-[#C76A3F]/10 border border-[#C76A3F]/30 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-skin-ink rounded-full font-semibold"
          >
            Avbryt
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 bg-skin-ink text-skin-cream rounded-full font-semibold disabled:opacity-60"
          >
            {busy ? "Publicerar …" : "Publicera"}
          </button>
        </div>
      </form>
    </div>
  );
}
