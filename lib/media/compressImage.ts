"use client";

/**
 * Client-side bildkomprimering innan upload — håller nere storleken på
 * hero-bilder och gruppomslag utan att gå via en edge function.
 *
 * För JPG-källor eller fotografiska bilder komprimerar vi till JPG.
 * För PNG-källor bevaras PNG-formatet så alfakanalen (transparens)
 * följer med — annars skulle transparenta pixlar bli svarta när
 * canvas serialiserar till JPG.
 */

export interface CompressedImage {
  blob: Blob;
  extension: "jpg" | "png";
  contentType: "image/jpeg" | "image/png";
}

export async function compressImage(
  file: File,
  { maxSide = 1600, quality = 0.82 }: { maxSide?: number; quality?: number } = {},
): Promise<CompressedImage> {
  const dataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  // Behåll PNG om källan är PNG (eller SVG → PNG) så alfakanalen bevaras.
  const isPng =
    file.type === "image/png" ||
    file.type === "image/svg+xml" ||
    file.name.toLowerCase().endsWith(".png");

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d context unavailable");
  // För PNG: tydliggör att canvas startar transparent (ingen opak bakgrund).
  if (isPng) ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const contentType = isPng ? "image/png" : "image/jpeg";
  const extension = isPng ? "png" : "jpg";

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("toBlob returned null"))),
      contentType,
      // PNG ignorerar quality-parametern men det är inget fel att skicka den.
      isPng ? undefined : quality,
    );
  });

  return { blob, extension, contentType };
}

/**
 * Bakåtkompatibelt alias — äldre kod anropar fortfarande `compressToJpg`.
 * Resultatet är nu formatkorrekt (PNG behålls när källan är PNG).
 */
export async function compressToJpg(
  file: File,
  opts?: { maxSide?: number; quality?: number },
): Promise<Blob> {
  const { blob } = await compressImage(file, opts);
  return blob;
}
