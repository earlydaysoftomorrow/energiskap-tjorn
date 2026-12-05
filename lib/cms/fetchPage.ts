import { createClient } from "@/lib/supabase/server";
import {
  parseBlocks,
  parseHeroBox,
  parseHeroOverlay,
  parseHomeSections,
  parseVisibility,
  parseContentWidth,
  type Block,
  type HeroBox,
  type HeroOverlay,
  type HomeSection,
  type Visibility,
  type ContentWidth,
} from "@/lib/cms/blocks";

export interface Page {
  id: string;
  slug: string;
  title: string;
  blocks: Block[];
  heroImagePath: string | null;
  heroBox: HeroBox;
  heroOverlay: HeroOverlay;
  heroHeight: number;
  heroTitleOnImage: boolean;
  heroFadeBottom: boolean;
  inNav: boolean;
  navOrder: number | null;
  visibility: Visibility;
  homeSections: HomeSection[] | null;
  contentWidth: ContentWidth;
  backgroundColor: string | null;
}

export async function fetchPage(slug: string): Promise<Page | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pages")
    .select(
      "id, slug, title, blocks, hero_image_path, hero_box, hero_overlay, hero_height, hero_title_on_image, hero_fade_bottom, in_nav, nav_order, visibility, home_sections, content_width, background_color",
    )
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    blocks: parseBlocks(data.blocks),
    heroImagePath: data.hero_image_path,
    heroBox: parseHeroBox(data.hero_box),
    heroOverlay: parseHeroOverlay(data.hero_overlay),
    heroHeight: typeof data.hero_height === "number" ? data.hero_height : 620,
    heroTitleOnImage: data.hero_title_on_image ?? true,
    heroFadeBottom: data.hero_fade_bottom ?? false,
    inNav: data.in_nav ?? true,
    navOrder: data.nav_order ?? null,
    visibility: parseVisibility(data.visibility),
    homeSections: data.home_sections ? parseHomeSections(data.home_sections) : null,
    contentWidth: parseContentWidth(data.content_width),
    backgroundColor: data.background_color ?? null,
  };
}

export async function listPages(): Promise<{ id: string; slug: string; title: string; visibility: Visibility }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pages")
    .select("id, slug, title, visibility")
    .order("title", { ascending: true });
  return (data ?? []).map((p) => ({ ...p, visibility: parseVisibility(p.visibility) }));
}

export async function fetchNavPages(): Promise<{ slug: string; title: string; nav_order: number | null }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pages")
    .select("slug, title, nav_order, in_nav, visibility")
    .eq("in_nav", true)
    .eq("visibility", "visible")
    .order("nav_order", { ascending: true, nullsFirst: false })
    .order("title", { ascending: true });
  return (data ?? []).map((p) => ({ slug: p.slug, title: p.title, nav_order: p.nav_order }));
}
