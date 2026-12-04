import type { Page } from "@/lib/cms/fetchPage";
import { BlockListEditor } from "./BlockListEditor";
import { BlockRenderer } from "./BlockRenderer";

interface Props {
  page: Page;
  canEdit: boolean;
}

export function EditablePage({ page, canEdit }: Props) {
  if (!canEdit) {
    return (
      <article className="max-w-prose mx-auto px-6 md:px-10 py-14">
        {page.blocks.map((b) => (
          <BlockRenderer key={b.id} block={b} />
        ))}
      </article>
    );
  }
  return (
    <div className="max-w-prose mx-auto px-6 md:px-10 py-14">
      <BlockListEditor
        rowId={page.id}
        table="pages"
        column="blocks"
        initial={page.blocks}
        canEdit
        uploadPrefix={`sida/${page.slug}`}
      />
    </div>
  );
}
