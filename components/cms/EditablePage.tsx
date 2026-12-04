import type { Page } from "@/lib/cms/fetchPage";
import { EditableText } from "./EditableText";

interface Props {
  page: Page;
  canEdit: boolean;
}

export function EditablePage({ page, canEdit }: Props) {
  return (
    <article className="max-w-prose mx-auto px-6 md:px-10 py-14">
      {page.blocks.map((b) => {
        if (b.type === "heading") {
          const headingClass =
            b.level === 1
              ? "font-serif text-4xl md:text-5xl font-semibold leading-[1.08] -tracking-[0.5px] text-skin-ink mt-10 first:mt-0"
              : b.level === 2
                ? "font-serif text-2xl md:text-3xl font-semibold leading-[1.15] text-skin-ink mt-10"
                : "font-serif text-xl md:text-2xl font-semibold text-skin-ink mt-8";
          return (
            <EditableText
              key={b.id}
              pageId={page.id}
              block={b}
              allBlocks={page.blocks}
              canEdit={canEdit}
              className={headingClass}
            />
          );
        }
        if (b.type === "paragraph") {
          return (
            <EditableText
              key={b.id}
              pageId={page.id}
              block={b}
              allBlocks={page.blocks}
              canEdit={canEdit}
              className="mt-4 text-[17px] leading-[1.6] text-skin-ink"
            />
          );
        }
        if (b.type === "image") {
          return (
            <div
              key={b.id}
              className="mt-8 aspect-[16/9] bg-skin-border rounded-skin overflow-hidden"
              aria-label={b.alt}
            />
          );
        }
        if (b.type === "button") {
          return (
            <a
              key={b.id}
              href={b.href}
              className={`inline-block mt-8 px-5 py-3 rounded-full font-semibold no-underline ${
                b.variant === "primary"
                  ? "bg-skin-accent text-skin-ink border-2 border-skin-ink"
                  : "bg-transparent text-skin-ink border-2 border-skin-ink"
              }`}
            >
              {b.text}
            </a>
          );
        }
        return null;
      })}
    </article>
  );
}
