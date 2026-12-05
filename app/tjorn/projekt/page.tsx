import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ProjectsListing } from "@/components/projects/ProjectsListing";
import { ProjectAdminActions } from "@/components/projects/ProjectAdminActions";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { fetchPage } from "@/lib/cms/fetchPage";
import { EditableText } from "@/components/cms/EditableText";
import { findBlock, parseVisibility, type HeadingBlock, type ParagraphBlock } from "@/lib/cms/blocks";
import type { ProjectStatus, Visibility } from "@/lib/types/database";

export const dynamic = "force-dynamic";

type Row = {
  slug: string;
  title: string;
  summary: string;
  cover_image_path: string | null;
  status: ProjectStatus;
  start_date: string | null;
  visibility: Visibility;
};

export default async function ProjektPage() {
  const supabase = await createClient();
  const [{ data: projects }, user, page] = await Promise.all([
    supabase
      .from("projects")
      .select("slug, title, summary, cover_image_path, status, start_date, visibility")
      .order("updated_at", { ascending: false }),
    getUserWithRole(),
    fetchPage("projekt"),
  ]);

  const editing = canEdit(user);
  const allRows = (projects ?? []) as Row[];
  // Dolda/arkiverade syns bara för admin, och visas med reducerad opacitet
  const rows = allRows
    .filter((r) => editing || parseVisibility(r.visibility) === "visible")
    .map((r) => ({ ...r, hidden: parseVisibility(r.visibility) !== "visible" }));

  const title = page ? findBlock<HeadingBlock>(page.blocks, "projekt-h1") ?? null : null;
  const lead = page ? findBlock<ParagraphBlock>(page.blocks, "projekt-lead") ?? null : null;

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <SiteNav variant="solid" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      <main className="max-w-6xl mx-auto px-5 md:px-14 py-10 md:py-14 pb-28 md:pb-14">
        <div className="flex items-start justify-between gap-6 flex-wrap mb-8">
          <div className="max-w-2xl">
            {title && page ? (
              <EditableText
                pageId={page.id}
                block={title}
                allBlocks={page.blocks}
                canEdit={editing}
                as="h1"
                className="font-serif text-4xl md:text-5xl font-semibold text-skin-ink -tracking-[0.5px]"
              />
            ) : (
              <h1 className="font-serif text-4xl md:text-5xl font-semibold text-skin-ink -tracking-[0.5px]">
                Projekt
              </h1>
            )}
            {lead && page && (
              <EditableText
                pageId={page.id}
                block={lead}
                allBlocks={page.blocks}
                canEdit={editing}
                as="p"
                className="mt-3 text-[17px] leading-[1.55] text-skin-ink/85"
              />
            )}
          </div>
          {editing && <ProjectAdminActions />}
        </div>

        {rows.length === 0 ? (
          <div className="py-16 text-center text-skin-muted">
            Inga projekt än.{" "}
            {editing
              ? "Klicka på »Nytt projekt« högst upp."
              : "Kom snart tillbaka — eller logga in som admin och skapa det första."}
          </div>
        ) : (
          <ProjectsListing rows={rows} />
        )}
      </main>
      <SiteFooter />
      <BottomTools />
    </>
  );
}
