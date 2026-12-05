import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Hero } from "@/components/home/Hero";
import { HomeSections } from "@/components/home/HomeSections";
import { HomeSectionsEditor } from "@/components/home/HomeSectionsEditor";
import { BlockListEditor } from "@/components/cms/BlockListEditor";
import { BlockRenderer } from "@/components/cms/BlockRenderer";
import { PageLayoutSettings } from "@/components/admin/PageLayoutSettings";
import { fetchPage } from "@/lib/cms/fetchPage";
import { fetchSiteSettings } from "@/lib/cms/fetchSiteSettings";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import {
  DEFAULT_HERO_BOX,
  DEFAULT_HERO_OVERLAY,
  defaultHomeSections,
} from "@/lib/cms/blocks";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [page, user, settings] = await Promise.all([
    fetchPage("hem"),
    getUserWithRole(),
    fetchSiteSettings(),
  ]);
  const editing = canEdit(user);
  const sections = page?.homeSections ?? defaultHomeSections();
  const bg = page?.backgroundColor ?? settings.backgroundColor;

  return (
    <div style={bg ? { background: bg } : undefined}>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <main>
        <div className="relative">
          <SiteNav
            variant="transparent"
            showDesktopTools
            signedIn={!!user}
            isAdmin={user?.role === "admin"}
          />
          <Hero
            pageId={page?.id ?? ""}
            blocks={page?.blocks ?? []}
            heroImagePath={page?.heroImagePath ?? null}
            heroBox={page?.heroBox ?? DEFAULT_HERO_BOX}
            heroOverlay={page?.heroOverlay ?? DEFAULT_HERO_OVERLAY}
            heroHeight={page?.heroHeight ?? 620}
            heroTitleOnImage={page?.heroTitleOnImage ?? true}
            heroFadeBottom={page?.heroFadeBottom ?? false}
            canEdit={editing}
          />
        </div>

        {editing && page && (
          <div className="max-w-6xl mx-auto px-5 md:px-14 pt-8 flex justify-end">
            <PageLayoutSettings
              table="pages"
              rowId={page.id}
              initialWidth={page.contentWidth}
              initialBg={page.backgroundColor}
            />
          </div>
        )}

        {page && editing ? (
          <div className="max-w-6xl mx-auto px-5 md:px-14 py-8">
            <BlockListEditor
              rowId={page.id}
              table="pages"
              column="blocks"
              initial={page.blocks.filter((b) => b.id !== "hero-title" && b.id !== "hero-intro")}
              canEdit
              uploadPrefix={`hem/block`}
            />
          </div>
        ) : page ? (
          page.blocks.filter((b) => b.id !== "hero-title" && b.id !== "hero-intro").length > 0 ? (
            <article className="max-w-6xl mx-auto px-5 md:px-14 py-8 grid grid-cols-12 gap-x-6 gap-y-6">
              {page.blocks
                .filter((b) => b.id !== "hero-title" && b.id !== "hero-intro")
                .map((b) => {
                  // Räkna om CSS-klass för bredd här för att respektera inställningen
                  const widthClass = b.width === "3/4" ? "col-span-12 md:col-span-9"
                    : b.width === "2/3" ? "col-span-12 md:col-span-8"
                    : b.width === "1/2" ? "col-span-12 md:col-span-6"
                    : b.width === "1/3" ? "col-span-12 md:col-span-4"
                    : b.width === "1/4" ? "col-span-6 md:col-span-3"
                    : "col-span-12";
                  return (
                    <div key={b.id} className={widthClass}>
                      <BlockRenderer block={b} />
                    </div>
                  );
                })}
            </article>
          ) : null
        ) : null}

        <HomeSections sections={sections} />

        {editing && page && <HomeSectionsEditor pageId={page.id} initial={sections} />}
      </main>
      <SiteFooter />
      <BottomTools />
    </div>
  );
}
