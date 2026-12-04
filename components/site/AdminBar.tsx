"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface Props {
  displayName: string;
}

export function AdminBar({ displayName }: Props) {
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  }

  return (
    <div className="w-full bg-skin-ink text-skin-cream px-4 py-2 flex items-center justify-between text-[11.5px] sticky top-0 z-40">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full bg-skin-accent"
        />
        <span className="font-semibold tracking-[0.02em]">
          Redigeringsläge · admin
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="opacity-70">{displayName}</span>
        <button
          onClick={signOut}
          className="bg-transparent text-skin-cream/80 hover:text-skin-cream text-[11px] underline-offset-2 hover:underline"
        >
          Logga ut
        </button>
      </div>
    </div>
  );
}
