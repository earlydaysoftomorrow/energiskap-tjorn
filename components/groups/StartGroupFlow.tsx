"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { GroupKind } from "@/lib/types/database";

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
  signedIn: boolean;
}

export function StartGroupFlow({ signedIn }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [summary, setSummary] = useState("");
  const [kind, setKind] = useState<GroupKind>("energigemenskap");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!touched) setSlug(slugify(title));
  }, [title, touched]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Fyll i gruppens namn.");
      return;
    }
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setError("Du behöver vara inloggad för att föreslå en grupp.");
      setBusy(false);
      return;
    }

    const { error: insertError } = await supabase.from("groups").insert({
      slug: slug.trim() || slugify(title),
      title: title.trim(),
      summary: summary.trim(),
      contact_email: email.trim() || null,
      kind,
      status: "proposed",
      created_by: userData.user.id,
    });

    if (insertError) {
      setError(insertError.message);
      setBusy(false);
      return;
    }

    setBusy(false);
    setOpen(false);
    router.push(`/tjorn/grupper/${slug.trim() || slugify(title)}`);
  }

  return (
    <section
      id="starta-ny-grupp"
      className="mt-16 bg-skin-ink text-skin-cream rounded-[22px] p-7 md:p-10 relative overflow-hidden"
    >
      <div className="max-w-xl">
        <div className="text-xs tracking-[0.08em] uppercase font-semibold text-skin-accent">
          Starta ny grupp
        </div>
        <h2 className="mt-2 font-serif text-2xl md:text-3xl font-semibold leading-[1.2]">
          Tänker du bilda en energigemenskap eller arbetsgrupp?
        </h2>
        <p className="mt-3 text-[15px] leading-[1.55] opacity-85">
          Lägg in ett förslag så kan vi lyfta fram det, bjuda in andra att gå med och
          hjälpa er på vägen. Du bestämmer själv över gruppens innehåll.
        </p>
        {signedIn ? (
          !open ? (
            <button
              onClick={() => setOpen(true)}
              className="mt-5 inline-flex items-center gap-2 px-5 py-3 bg-skin-accent text-skin-ink rounded-full font-semibold"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              Föreslå ny grupp
            </button>
          ) : (
            <form onSubmit={submit} className="mt-6 flex flex-col gap-3 bg-skin-cream text-skin-ink p-5 rounded-[16px]">
              <label className="block">
                <span className="text-xs font-semibold">Namn på gruppen</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold">
                  URL-slug <span className="text-skin-muted font-normal">· /tjorn/grupper/<b>{slug || "…"}</b></span>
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
                <span className="text-xs font-semibold">Typ</span>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as GroupKind)}
                  className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
                >
                  <option value="energigemenskap">Energigemenskap</option>
                  <option value="arbetsgrupp">Arbetsgrupp</option>
                  <option value="natverk">Nätverk</option>
                  <option value="annat">Annat</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold">Kort beskrivning</span>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={3}
                  className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40 resize-y"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold">Kontakt-e-post (valfritt)</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-white focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
                />
              </label>
              {error && (
                <div role="alert" className="text-sm text-[#C76A3F] bg-[#C76A3F]/10 border border-[#C76A3F]/30 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2.5 rounded-full font-semibold">
                  Avbryt
                </button>
                <button type="submit" disabled={busy} className="px-5 py-2.5 bg-skin-ink text-skin-cream rounded-full font-semibold disabled:opacity-60">
                  {busy ? "Skickar in …" : "Lägg in förslag"}
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="mt-5 text-sm opacity-85">
            Du behöver vara inloggad som medlem.{" "}
            <a href="/login" className="underline underline-offset-2 text-skin-accent no-underline hover:underline">
              Logga in
            </a>{" "}
            så kan du föreslå en grupp.
          </div>
        )}
      </div>
    </section>
  );
}
