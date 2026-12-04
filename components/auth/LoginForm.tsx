"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError("Fel e-post eller lösenord.");
      setBusy(false);
      return;
    }

    router.refresh();
    router.push("/");
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3">
      <label className="block">
        <span className="text-xs font-semibold text-skin-ink">E-post</span>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-skin-bg text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
        />
      </label>
      <label className="block">
        <span className="text-xs font-semibold text-skin-ink">Lösenord</span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full px-3.5 py-3 rounded-xl border border-skin-border bg-skin-bg text-skin-ink focus:outline-none focus:ring-2 focus:ring-skin-primary/40"
        />
      </label>
      {error && (
        <div
          role="alert"
          className="text-sm text-[#C76A3F] bg-[#C76A3F]/10 border border-[#C76A3F]/30 rounded-lg px-3 py-2"
        >
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={busy}
        className="mt-2 px-5 py-3 bg-skin-ink text-skin-cream rounded-full font-semibold disabled:opacity-60"
      >
        {busy ? "Loggar in …" : "Logga in"}
      </button>
    </form>
  );
}
