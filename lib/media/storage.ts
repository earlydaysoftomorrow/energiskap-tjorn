// Supabase Storage helpers — URL-byggare och enkel uppladdning.

const BUCKET = "energiskap-tjorn";

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL!;
}

/** Public URL for a storage path (bucket is public read). */
export function publicUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${supabaseUrl()}/storage/v1/object/public/${BUCKET}/${path}`;
}

/** Publik transformerad URL (resize via Supabase Image Transformations). */
export function transformedUrl(
  path: string | null | undefined,
  opts: { width?: number; height?: number; quality?: number; resize?: "cover" | "contain" | "fill" } = {},
): string | null {
  if (!path) return null;
  const params = new URLSearchParams();
  if (opts.width) params.set("width", String(opts.width));
  if (opts.height) params.set("height", String(opts.height));
  if (opts.quality) params.set("quality", String(opts.quality));
  if (opts.resize) params.set("resize", opts.resize);
  const q = params.toString();
  return `${supabaseUrl()}/storage/v1/render/image/public/${BUCKET}/${path}${q ? "?" + q : ""}`;
}

export const STORAGE_BUCKET = BUCKET;
