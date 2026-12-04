import { HeroBackground } from "./HeroBackground";
import { EditableText } from "@/components/cms/EditableText";
import { findBlock, type HeadingBlock, type ParagraphBlock, type Block } from "@/lib/cms/blocks";

interface Props {
  pageId: string;
  blocks: Block[];
  heroImagePath: string | null;
  canEdit: boolean;
}

export function Hero({ pageId, blocks, heroImagePath, canEdit }: Props) {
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

        <div className="relative z-10 pt-[260px] md:pt-[220px] px-5 md:px-14 max-w-xl md:max-w-2xl">
          <div className="relative bg-skin-cream border-[1.5px] md:border-2 border-skin-ink rounded-[22px] md:rounded-[28px] p-5 md:p-10 shadow-[0_8px_28px_rgba(20,32,40,0.18)] md:shadow-[0_20px_50px_rgba(20,32,40,0.20)]">
            <EditableText
              pageId={pageId}
              block={title}
              allBlocks={blocks}
              canEdit={canEdit}
              as="h1"
              className="font-serif text-[26px] md:text-[56px] font-semibold leading-[1.02] md:leading-[1.02] -tracking-[0.4px] md:-tracking-[1px] text-skin-ink"
            />
            <EditableText
              pageId={pageId}
              block={intro}
              allBlocks={blocks}
              canEdit={canEdit}
              as="p"
              className="mt-2.5 md:mt-4 text-[13.5px] md:text-[17px] leading-[1.5] text-skin-ink/90 max-w-[430px]"
            />
            <div className="mt-5 md:mt-5 hidden md:flex items-center gap-3">
              <a
                href="/bli-medlem"
                className="px-5 py-3.5 bg-skin-accent text-skin-ink border-2 border-skin-ink rounded-full text-[15px] font-semibold no-underline"
              >
                Bli medlem
              </a>
              <a
                href="/tjorn/om-foreningen"
                className="px-2 py-3.5 text-skin-ink text-[15px] font-semibold no-underline"
              >
                Läs om föreningen →
              </a>
            </div>
            <svg
              width="24"
              height="20"
              viewBox="0 0 24 20"
              aria-hidden="true"
              className="absolute left-7 -bottom-[18px] md:hidden"
            >
              <path
                d="M 2 0 L 22 0 L 10 18 Z"
                fill="#F5EEE0"
                stroke="#142028"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path d="M 3 0 L 21 0" stroke="#F5EEE0" strokeWidth="2" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
