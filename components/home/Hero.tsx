import { HeroBackground } from "./HeroBackground";
import { HeroOverlay } from "./HeroOverlay";
import { HeroBox } from "./HeroBox";
import { HeroSettingsPanel } from "./HeroSettingsPanel";
import { EditableText } from "@/components/cms/EditableText";
import {
  findBlock,
  type HeadingBlock,
  type ParagraphBlock,
  type Block,
  type HeroBox as HeroBoxT,
  type HeroOverlay as HeroOverlayT,
} from "@/lib/cms/blocks";

interface Props {
  pageId: string;
  blocks: Block[];
  heroImagePath: string | null;
  heroBox: HeroBoxT;
  heroOverlay: HeroOverlayT;
  heroHeight: number;
  heroTitleOnImage: boolean;
  heroFadeBottom: boolean;
  canEdit: boolean;
}

export function Hero({
  pageId,
  blocks,
  heroImagePath,
  heroBox,
  heroOverlay,
  heroHeight,
  heroTitleOnImage,
  heroFadeBottom,
  canEdit,
}: Props) {
  const title = findBlock<HeadingBlock>(blocks, "hero-title") ?? {
    id: "hero-title",
    type: "heading" as const,
    level: 1 as const,
    text: "Energi vi gör tillsammans på Tjörn",
  };
  const intro = findBlock<ParagraphBlock>(blocks, "hero-intro") ?? {
    id: "hero-intro",
    type: "paragraph" as const,
    text: "En förening för demokratisk, lokal och ekologiskt hållbar energi — kunskap, delning, beredskap och lokala energigemenskaper.",
  };

  const titleContent = (
    <>
      <EditableText
        pageId={pageId}
        block={title}
        allBlocks={blocks}
        canEdit={canEdit}
        as="h1"
        className="font-serif text-[26px] md:text-[48px] font-semibold leading-[1.05] -tracking-[0.4px] md:-tracking-[1px]"
      />
      <EditableText
        pageId={pageId}
        block={intro}
        allBlocks={blocks}
        canEdit={canEdit}
        as="p"
        className="mt-2.5 md:mt-4 text-[13.5px] md:text-[16px] leading-[1.5] opacity-90 max-w-[430px]"
      />
      <div className="mt-4 hidden md:flex items-center gap-3">
        <a
          href="/bli-medlem"
          className="px-5 py-3 bg-skin-accent text-skin-ink border-2 border-skin-ink rounded-full text-[14px] font-semibold no-underline"
        >
          Bli medlem
        </a>
        <a
          href="/tjorn/om-foreningen"
          className="text-[14px] font-semibold no-underline"
          style={{ color: heroBox.text_color }}
        >
          Läs om föreningen →
        </a>
      </div>
    </>
  );

  return (
    <section className="relative overflow-hidden bg-[#9FC6D6]" aria-label="Välkomst">
      <div className="relative" style={{ height: `${heroHeight}px` }}>
        <HeroBackground pageId={pageId} heroImagePath={heroImagePath} canEdit={canEdit} />
        <HeroOverlay overlay={heroOverlay} />

        {heroFadeBottom && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
            style={{ background: "linear-gradient(0deg, var(--skin-bg) 0%, transparent 100%)" }}
          />
        )}

        {heroTitleOnImage && <HeroBox box={heroBox}>{titleContent}</HeroBox>}

        {canEdit && (
          <HeroSettingsPanel
            table="pages"
            rowId={pageId}
            initialBox={heroBox}
            initialOverlay={heroOverlay}
            initialHeight={heroHeight}
            initialTitleOnImage={heroTitleOnImage}
            initialFadeBottom={heroFadeBottom}
            maxHeight={1000}
          />
        )}
      </div>

      {!heroTitleOnImage && (
        <div className="max-w-3xl mx-auto px-5 md:px-14 py-10" style={{ color: heroBox.text_color }}>
          {titleContent}
        </div>
      )}
    </section>
  );
}
