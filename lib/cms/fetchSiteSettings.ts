import { createClient } from "@/lib/supabase/server";
import { parseBlocks, DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/cms/blocks";

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("site_name, nav_title, logo_image_path, background_color, footer_blocks")
    .eq("id", "main")
    .maybeSingle();

  if (!data) return DEFAULT_SITE_SETTINGS;

  return {
    siteName: data.site_name ?? DEFAULT_SITE_SETTINGS.siteName,
    navTitle: data.nav_title ?? DEFAULT_SITE_SETTINGS.navTitle,
    logoImagePath: data.logo_image_path ?? null,
    backgroundColor: data.background_color ?? null,
    footerBlocks: parseBlocks(data.footer_blocks),
  };
}
