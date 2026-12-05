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
import type { GroupRow, GroupKind } from "@/lib/types/database";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<GroupKind, string> = {
  energigemenskap: "Energigemenskap",
  arbetsgrupp: "Arbetsgrupp",
  natverk: "Nätverk",
  annat: "Grupp",
};

export default async function GroupDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: group }, user] = await Promise.all([
    supabase
      .from("groups")
      .select(
        "id, slug, title, summary, body_blocks, cover_image_path, kind, status, contact_email, created_by, visibility, hero_box, hero_overlay, hero_height, hero_title_on_image, hero_fade_bottom, content_width, background_color",
      )
      .eq("slug", slug)
      .maybeSingle(),
    getUserWithRole(),
  ]);

  if (!group) notFound();

  const g = group as GroupRow;
  const isOwner = !!(user && g.created_by === user.id);
  const editing = canEdit(user) || isOwner;
  const visibility = parseVisibility(g.visibility);
  if (!editing && visibility !== "visible") notFound();

  const heroBox = parseHeroBox(g.hero_box);
  const heroOverlay = parseHeroOverlay(g.hero_overlay);
  const width = parseContentWidth(g.content_width);

  const titleBlock = (
    <>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-block bg-skin-cream border border-skin-border px-3 py-1 rounded-full text-[11px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
          {KIND_LABEL[g.kind]}
        </span>
        {g.status === "proposed" && (
          <span className="inline-block bg-skin-accent/20 border border-skin-accent/60 px-3 py-1 rounded-full text-[11px] font-semibold text-skin-ink">
            Föreslagen
          </span>
        )}
      </div>
      <h1 className="mt-3 font-serif text-4xl md:text-5xl font-semibold -tracking-[0.5px]">{g.title}</h1>
    </>
  );

  return (
    <div style={g.background_color ? { background: g.background_color } : undefined}>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <div className="relative z-30">
        <SiteNav variant="transparent" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      </div>
      <div className="relative -mt-[88px] md:-mt-[100px]">
        <DetailHero
          table="groups"
          rowId={g.id}
          coverPath={g.cover_image_path}
          heroBox={heroBox}
          heroOverlay={heroOverlay}
          heroHeight={g.hero_height}
          heroTitleOnImage={g.hero_title_on_image}
          heroFadeBottom={g.hero_fade_bottom}
          canEdit={editing}
          uploadPrefix={`grupper/${g.slug}/omslag`}
          title={titleBlock}
          topMeta={
            <nav className="mb-4 text-sm text-skin-muted">
              <Link href="/tjorn/grupper" className="text-skin-primary no-underline hover:underline">
                ← Grupper
              </Link>
            </nav>
          }
        />
      </div>
      <main className={`${WIDTH_CONTAINER_CLASS[width]} pt-6 pb-28 md:pb-20`}>
        {editing && (
          <div className="mb-4 flex justify-end items-center gap-2 flex-wrap">
            <PageLayoutSettings table="groups" rowId={g.id} initialWidth={width} initialBg={g.background_color} />
            <AdminActions
              table="groups"
              rowId={g.id}
              currentVisibility={visibility}
              duplicate={{ slug: g.slug, title: g.title }}
              afterDeleteHref="/tjorn/grupper"
              label={g.title}
            />
          </div>
        )}

        <EditableSummary
          table="groups"
          rowId={g.id}
          initial={g.summary}
          canEdit={editing}
          placeholder="Lägg till en ingresstext …"
          className="mt-2 font-serif text-[20px] md:text-[22px] leading-[1.45] text-skin-ink/85"
        />

        {g.contact_email && (
          <p className="mt-3 text-[14px] text-skin-muted">
            Kontakt: <a href={`mailto:${g.contact_email}`} className="text-skin-primary">{g.contact_email}</a>
          </p>
        )}

        <BlockListEditor
          rowId={g.id}
          table="groups"
          column="body_blocks"
          initial={parseBlocks(g.body_blocks)}
          canEdit={editing}
          uploadPrefix={`grupper/${g.slug}`}
        />
      </main>
      <SiteFooter />
      <BottomTools />
    </div>
  );
}
