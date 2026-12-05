import { notFound } from "next/navigation";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { DetailHero } from "@/components/cms/DetailHero";
import { BlockListEditor } from "@/components/cms/BlockListEditor";
import { BlockRenderer } from "@/components/cms/BlockRenderer";
import { AdminActions } from "@/components/admin/AdminActions";
import { PageNavSettings } from "@/components/admin/PageNavSettings";
import { PageLayoutSettings } from "@/components/admin/PageLayoutSettings";
import { fetchPage } from "@/lib/cms/fetchPage";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { WIDTH_CONTAINER_CLASS } from "@/lib/cms/blocks";

export const dynamic = "force-dynamic";

const RESERVED = new Set(["projekt", "grupper", "aktiviteter"]);

export default async function TjornSlug({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (RESERVED.has(slug)) notFound();

  const [page, user] = await Promise.all([fetchPage(slug), getUserWithRole()]);
  if (!page) notFound();

  const editing = canEdit(user);
  if (!editing && page.visibility !== "visible") notFound();

  return (
    <div style={page.backgroundColor ? { background: page.backgroundColor } : undefined}>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <div className="relative z-30">
        <SiteNav variant="transparent" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      </div>
      <div className="relative -mt-[88px] md:-mt-[100px]">
        <DetailHero
          table="pages"
          rowId={page.id}
          coverPath={page.heroImagePath}
          coverField="hero_image_path"
          heroBox={page.heroBox}
          heroOverlay={page.heroOverlay}
          heroHeight={page.heroHeight}
          heroTitleOnImage={page.heroTitleOnImage}
          heroFadeBottom={page.heroFadeBottom}
          canEdit={editing}
          uploadPrefix={`sida/${page.slug}/hero`}
          title={
            <h1 className="font-serif text-4xl md:text-5xl font-semibold -tracking-[0.5px]">
              {page.title}
            </h1>
          }
        />
      </div>
      <main className={`${WIDTH_CONTAINER_CLASS[page.contentWidth]} pt-6 pb-28 md:pb-20`}>
        {editing && (
          <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
            <PageNavSettings pageId={page.id} initialInNav={page.inNav} initialNavOrder={page.navOrder} />
            <div className="flex items-center gap-2 flex-wrap">
              <PageLayoutSettings
                table="pages"
                rowId={page.id}
                initialWidth={page.contentWidth}
                initialBg={page.backgroundColor}
              />
              <AdminActions
                table="pages"
                rowId={page.id}
                currentVisibility={page.visibility}
                duplicate={{ slug: page.slug, title: page.title }}
                afterDeleteHref="/"
                label={page.title}
              />
            </div>
          </div>
        )}

        {editing ? (
          <BlockListEditor
            rowId={page.id}
            table="pages"
            column="blocks"
            initial={page.blocks}
            canEdit
            uploadPrefix={`sida/${page.slug}`}
          />
        ) : (
          <article className="mt-10">
            {page.blocks.map((b) => (
              <BlockRenderer key={b.id} block={b} />
            ))}
          </article>
        )}
      </main>
      <SiteFooter />
      <BottomTools />
    </div>
  );
}
