import { createClient } from "@/lib/supabase/server";
import {
  parseBlocks, parseFontHeading, parseFontBody, parseButtonStyle,
  DEFAULT_SITE_SETTINGS, type SiteSettings,
} from "@/lib/cms/blocks";

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select(
      "site_name, nav_title, logo_image_path, background_color, footer_background_color, footer_blocks, font_heading, font_body, button_style, body_text_color, footer_text_color, body_text_size, heading_size_scale",
    )
    .eq("id", "main")
    .maybeSingle();

  if (!data) return DEFAULT_SITE_SETTINGS;

  return {
    siteName: data.site_name ?? DEFAULT_SITE_SETTINGS.siteName,
    navTitle: data.nav_title ?? DEFAULT_SITE_SETTINGS.navTitle,
    logoImagePath: data.logo_image_path ?? null,
    backgroundColor: data.background_color ?? null,
    footerBackgroundColor: data.footer_background_color ?? null,
    footerBlocks: parseBlocks(data.footer_blocks),
    fontHeading: parseFontHeading(data.font_heading),
    fontBody: parseFontBody(data.font_body),
    buttonStyle: parseButtonStyle(data.button_style),
    bodyTextColor: data.body_text_color ?? null,
    footerTextColor: data.footer_text_color ?? null,
    bodyTextSize: typeof data.body_text_size === "number" ? data.body_text_size : 16,
    headingSizeScale: typeof data.heading_size_scale === "number" ? Number(data.heading_size_scale) : 1,
  };
}
