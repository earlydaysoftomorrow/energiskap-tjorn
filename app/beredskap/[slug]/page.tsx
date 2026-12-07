import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { BeredskapTool } from "@/components/beredskap/BeredskapTool";
import type { SavedAnalysis, SavedState } from "@/components/beredskap/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase env vars");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "energiskap_tjorn" },
  });
}

async function fetchAnalysis(slug: string): Promise<SavedAnalysis | null> {
  const admin = getAdmin();
  const { data, error } = await admin
    .from("analyser")
    .select("slug, name, state, created_at, updated_at")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  return data as SavedAnalysis;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const analysis = await fetchAnalysis(slug);
  return {
    title: analysis?.name
      ? `${analysis.name} · Beredskapsanalys · Energiskap Tjörn`
      : "Beredskapsanalys · Energiskap Tjörn",
    description: analysis
      ? `Delad beredskaps- och off-grid-analys från Energiskap Tjörn.`
      : "Sparad beredskapsanalys.",
    robots: { index: false }, // saved analyses shouldn't be indexed
  };
}

export default async function SavedBeredskapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const analysis = await fetchAnalysis(slug);
  if (!analysis) notFound();
  // Normalise state in case a future version-field is added
  const state = analysis.state as SavedState;
  return <BeredskapTool initialAnalysis={{ ...analysis, state }} />;
}
