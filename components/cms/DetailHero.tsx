"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";
import { HeroBox } from "@/components/home/HeroBox";
import { HeroOverlay as HeroOverlayView } from "@/components/home/HeroOverlay";
import { HeroSettingsPanel } from "@/components/home/HeroSettingsPanel";
import type {
  HeroBox as HeroBoxT,
  HeroOverlay as HeroOverlayT,
} from "@/lib/cms/blocks";

type Table = "pages" | "projects" | "groups" | "activities";

interface Props {
  table: Table;
  rowId: string;
  coverPath: string | null;
  /** Kolumnen som lagrar sökvägen i den valda tabellen. Pages = hero_image_path, övriga = cover_image_path. */
  coverField?: "cover_image_path" | "hero_image_path";
  heroBox: HeroBoxT;
  heroOverlay: HeroOverlayT;
  heroHeight: number;
  heroTitleOnImage: boolean;
  heroFadeBottom: boolean;
  canEdit: boolean;
  uploadPrefix: string;
  /** Rendras inuti HeroBox eller under bilden beroende på heroTitleOnImage. */
  title: ReactNode;
  /** Valfritt: kompaktare "titel-kontext" (chips, dates, back-link). */
  topMeta?: ReactNode;
}

export function DetailHero({
  table,
  rowId,
  coverPath,
  coverField = "cover_image_path",
  heroBox,
  heroOverlay,
  heroHeight,
  heroTitleOnImage,
  heroFadeBottom,
  canEdit,
  uploadPrefix,
  title,
  topMeta,
}: Props) {
  const router = useRouter();

  const bgUrl = coverPath
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/render/image/public/energiskap-tjorn/${coverPath}?width=2400&quality=84&resize=cover`
    : null;

  async function saveCover(path: string) {
    const supabase = createClient();
    await supabase.from(table).update({ [coverField]: path }).eq("id", rowId);
    router.refresh();
  }

  return (
    <>
      <div
        className="relative w-full bg-gradient-to-br from-skin-forest to-skin-sea overflow-hidden"
        style={{
          height: `${heroHeight}px`,
          backgroundImage: bgUrl ? `url(${bgUrl})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <HeroOverlayView overlay={heroOverlay} />
        {heroFadeBottom && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
            style={{
              background: "linear-gradient(0deg, var(--skin-bg) 0%, transparent 100%)",
            }}
          />
        )}

        {heroTitleOnImage && (
          <HeroBox box={heroBox}>
            {topMeta}
            {title}
          </HeroBox>
        )}

        {canEdit && (
          <>
            {/* Positionerad under toppnaven (som är ~88px hög) så knappen inte hamnar bakom den */}
            <div className="absolute top-24 md:top-28 right-4 z-40">
              <ImageUpload pathPrefix={uploadPrefix} label="Byt hero-bild" compact onUploaded={saveCover} />
            </div>
            <HeroSettingsPanel
              table={table}
              rowId={rowId}
              initialBox={heroBox}
              initialOverlay={heroOverlay}
              initialHeight={heroHeight}
              initialTitleOnImage={heroTitleOnImage}
              initialFadeBottom={heroFadeBottom}
              maxHeight={table === "pages" ? 900 : 700}
            />
          </>
        )}
      </div>

      {!heroTitleOnImage && (
        <div className="max-w-3xl mx-auto px-5 md:px-10 pt-8">
          {topMeta}
          {title}
        </div>
      )}
    </>
  );
}
