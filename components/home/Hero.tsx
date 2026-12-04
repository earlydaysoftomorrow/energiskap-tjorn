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
  canEdit: boolean;
}

export function Hero({ pageId, blocks, heroImagePath, heroBox, heroOverlay, canEdit }: Props) {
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

  return (
    <section className="relative overflow-hidden bg-[#9FC6D6]" aria-label="Välkomst">
      <div className="relative h-[620px] md:h-[620px]">
        <HeroBackground pageId={pageId} heroImagePath={heroImagePath} canEdit={canEdit} />
        <HeroOverlay overlay={heroOverlay} />

        <HeroBox box={heroBox}>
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
        </HeroBox>

        {canEdit && (
          <HeroSettingsPanel pageId={pageId} initialBox={heroBox} initialOverlay={heroOverlay} />
        )}
      </div>
    </section>
  );
}
