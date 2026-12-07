/**
 * GET /api/beredskap/[slug]
 * Returns { slug, name, state, created_at, updated_at } or 404.
 */

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase env vars");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "energiskap_tjorn" },
  });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!slug || slug.length > 64) {
    return NextResponse.json({ error: "Ogiltig slug." }, { status: 400 });
  }
  const admin = getAdmin();
  const { data, error } = await admin
    .from("analyser")
    .select("slug, name, state, created_at, updated_at")
    .eq("slug", slug)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Databasfel." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Hittar inte." }, { status: 404 });
  return NextResponse.json(data);
}
