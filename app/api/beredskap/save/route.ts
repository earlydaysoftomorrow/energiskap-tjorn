/**
 * POST /api/beredskap/save
 *
 * Body: { name: string, state: SavedState, slug?: string, edit_token?: string }
 *
 * - If slug and edit_token are provided and match, updates the existing analysis.
 * - Otherwise creates a new analysis and returns { slug, edit_token }.
 *
 * Uses the service-role key to bypass RLS; access control is enforced here.
 */

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "energiskap_tjorn" },
  });
}

function genSlug(len = 8): string {
  // Lowercase letters + digits, omitting look-alike characters (0,1,l,o)
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  let s = "";
  for (let i = 0; i < len; i++) s += chars[buf[i] % chars.length];
  return s;
}

function genToken(): string {
  const buf = new Uint8Array(32);
  crypto.getRandomValues(buf);
  return Array.from(buf).map(b => b.toString(16).padStart(2, "0")).join("");
}

interface SaveBody {
  name?: unknown;
  state?: unknown;
  slug?: unknown;
  edit_token?: unknown;
}

export async function POST(req: Request) {
  let body: SaveBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const state = body.state;
  const slug = typeof body.slug === "string" ? body.slug : undefined;
  const edit_token = typeof body.edit_token === "string" ? body.edit_token : undefined;

  if (!name) return NextResponse.json({ error: "Namn krävs." }, { status: 400 });
  if (name.length > 200) return NextResponse.json({ error: "Namn för långt." }, { status: 400 });
  if (!state || typeof state !== "object") return NextResponse.json({ error: "state krävs." }, { status: 400 });

  const stateJson = JSON.stringify(state);
  if (stateJson.length > 500 * 1024) {
    return NextResponse.json({ error: "Analysen är för stor." }, { status: 413 });
  }

  let admin;
  try {
    admin = getAdmin();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: `Konfigurationsfel: ${msg}` }, { status: 500 });
  }

  // ─ Update existing ─
  if (slug && edit_token) {
    const { data: existing, error: selErr } = await admin
      .from("analyser")
      .select("edit_token")
      .eq("slug", slug)
      .maybeSingle();
    if (selErr) {
      console.error("[beredskap/save] select error:", selErr);
      return NextResponse.json({ error: `Databasfel: ${selErr.message}` }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: "Hittar inte analysen." }, { status: 404 });
    }
    if (existing.edit_token !== edit_token) {
      return NextResponse.json({ error: "Ogiltig edit-token." }, { status: 403 });
    }
    const { error: upErr } = await admin
      .from("analyser")
      .update({ name, state, updated_at: new Date().toISOString() })
      .eq("slug", slug);
    if (upErr) {
      console.error("[beredskap/save] update error:", upErr);
      return NextResponse.json({ error: `Kunde inte uppdatera: ${upErr.message}` }, { status: 500 });
    }
    return NextResponse.json({ slug, edit_token });
  }

  // ─ Create new ─
  let newSlug = genSlug();
  for (let attempts = 0; attempts < 5; attempts++) {
    const { data, error: slugErr } = await admin
      .from("analyser")
      .select("slug")
      .eq("slug", newSlug)
      .maybeSingle();
    if (slugErr) {
      console.error("[beredskap/save] slug-check error:", slugErr);
      return NextResponse.json({
        error: `Kunde inte nå databasen: ${slugErr.message}${slugErr.hint ? ` (${slugErr.hint})` : ""}`,
      }, { status: 500 });
    }
    if (!data) break;
    newSlug = genSlug();
  }
  const newToken = genToken();
  const { error: insErr } = await admin
    .from("analyser")
    .insert({ slug: newSlug, name, state, edit_token: newToken });
  if (insErr) {
    console.error("[beredskap/save] insert error:", insErr);
    return NextResponse.json({
      error: `Kunde inte skapa analysen: ${insErr.message}${insErr.hint ? ` (${insErr.hint})` : ""}${insErr.details ? ` [${insErr.details}]` : ""}`,
    }, { status: 500 });
  }

  return NextResponse.json({ slug: newSlug, edit_token: newToken });
}
