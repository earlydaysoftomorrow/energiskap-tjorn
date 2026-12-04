import { createClient } from "@/lib/supabase/server";
import { parseBlocks, type Block } from "@/lib/cms/blocks";

export interface Page {
  id: string;
  slug: string;
  title: string;
  blocks: Block[];
  heroImagePath: string | null;
}

export async function fetchPage(slug: string): Promise<Page | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pages")
    .select("id, slug, title, blocks, hero_image_path")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    blocks: parseBlocks(data.blocks),
    heroImagePath: data.hero_image_path,
  };
}

export async function listPages(): Promise<{ id: string; slug: string; title: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pages")
    .select("id, slug, title")
    .order("title", { ascending: true });
  return data ?? [];
}
