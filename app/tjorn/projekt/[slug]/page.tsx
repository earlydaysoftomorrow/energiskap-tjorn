import { notFound } from "next/navigation";
import Link from "next/link";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { DetailHero } from "@/components/cms/DetailHero";
import { EditableSummary } from "@/components/projects/EditableSummary";
import { BlockListEditor } from "@/components/cms/BlockListEditor";
import { AdminActions } from "@/components/admin/AdminActions";
import { PageLayoutSettings } from "@/components/admin/PageLayoutSettings";
import {
  parseBlocks,
  parseHeroBox,
  parseHeroOverlay,
  parseVisibility,
  parseContentWidth,
  WIDTH_CONTAINER_CLASS,
} from "@/lib/cms/blocks";
import type { ProjectRow, ProjectStatus } from "@/lib/types/database";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planering",
  active: "Pågår",
  paused: "Paus",
  done: "Avslutat",
};

export default async function ProjectDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: project }, user] = await Promise.all([
    supabase
      .from("projects")
      .select(
        "id, slug, title, summary, body_blocks, cover_image_path, status, start_date, end_date, visibility, hero_box, hero_overlay, hero_height, hero_title_on_image, hero_fade_bottom, content_width, background_color",
      )
      .eq("slug", slug)
      .maybeSingle(),
    getUserWithRole(),
  ]);

  if (!project) notFound();

  const p = project as ProjectRow;
  const editing = canEdit(user);
  const visibility = parseVisibility(p.visibility);
  if (!editing && visibility !== "visible") notFound();

  const heroBox = parseHeroBox(p.hero_box);
  const heroOverlay = parseHeroOverlay(p.hero_overlay);
  const width = parseContentWidth(p.content_width);

  const titleBlock = (
    <>
      <div className="inline-block bg-skin-cream border border-skin-border px-3 py-1 rounded-full text-[11px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
        {STATUS_LABEL[p.status]}
      </div>
      <h1
        className={`mt-3 font-serif text-4xl md:text-5xl font-semibold -tracking-[0.5px] ${
          p.hero_title_on_image ? "" : "text-skin-ink"
        }`}
      >
        {p.title}
      </h1>
    </>
  );

  return (
    <div style={p.background_color ? { background: p.background_color } : undefined}>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <div className="relative z-30">
        <SiteNav variant="transparent" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      </div>
      <div className="relative -mt-[88px] md:-mt-[100px]">
        <DetailHero
          table="projects"
          rowId={p.id}
          coverPath={p.cover_image_path}
          heroBox={heroBox}
          heroOverlay={heroOverlay}
          heroHeight={p.hero_height}
          heroTitleOnImage={p.hero_title_on_image}
          heroFadeBottom={p.hero_fade_bottom}
          canEdit={editing}
          uploadPrefix={`projekt/${p.slug}/omslag`}
          title={titleBlock}
          topMeta={
            <nav className="mb-4 text-sm text-skin-muted">
              <Link href="/tjorn/projekt" className="text-skin-primary no-underline hover:underline">
                ← Projekt
              </Link>
            </nav>
          }
        />
      </div>
      <main className={`${WIDTH_CONTAINER_CLASS[width]} pt-6 pb-28 md:pb-20`}>
        {editing && (
          <div className="mb-4 flex justify-end items-center gap-2 flex-wrap">
            <PageLayoutSettings table="projects" rowId={p.id} initialWidth={width} initialBg={p.background_color} />
            <AdminActions
              table="projects"
              rowId={p.id}
              currentVisibility={visibility}
              duplicate={{ slug: p.slug, title: p.title }}
              afterDeleteHref="/tjorn/projekt"
              label={p.title}
            />
          </div>
        )}

        <EditableSummary
          table="projects"
          rowId={p.id}
          initial={p.summary}
          canEdit={editing}
          placeholder="Lägg till en ingresstext under rubriken …"
          className="mt-2 font-serif text-[20px] md:text-[22px] leading-[1.45] text-skin-ink/85"
        />

        <BlockListEditor
          rowId={p.id}
          table="projects"
          column="body_blocks"
          initial={parseBlocks(p.body_blocks)}
          canEdit={editing}
          uploadPrefix={`projekt/${p.slug}`}
        />
      </main>
      <SiteFooter />
      <BottomTools />
    </div>
  );
}
