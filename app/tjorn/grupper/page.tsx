import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { GroupCard } from "@/components/groups/GroupCard";
import { StartGroupFlow } from "@/components/groups/StartGroupFlow";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { fetchPage } from "@/lib/cms/fetchPage";
import { EditableText } from "@/components/cms/EditableText";
import { findBlock, parseVisibility, type HeadingBlock, type ParagraphBlock } from "@/lib/cms/blocks";
import type { GroupKind, GroupStatus, Visibility } from "@/lib/types/database";

export const dynamic = "force-dynamic";

type Row = {
  slug: string;
  title: string;
  summary: string;
  cover_image_path: string | null;
  kind: GroupKind;
  status: GroupStatus;
  visibility: Visibility;
};

export default async function GrupperPage() {
  const supabase = await createClient();
  const [{ data: groups }, user, page] = await Promise.all([
    supabase
      .from("groups")
      .select("slug, title, summary, cover_image_path, kind, status, visibility")
      .order("updated_at", { ascending: false }),
    getUserWithRole(),
    fetchPage("grupper"),
  ]);

  const editing = canEdit(user);
  const rows = ((groups ?? []) as Row[]).filter(
    (r) => editing || parseVisibility(r.visibility) === "visible",
  );

  const title = page ? findBlock<HeadingBlock>(page.blocks, "grupper-h1") : null;
  const lead = page ? findBlock<ParagraphBlock>(page.blocks, "grupper-lead") : null;

  const active = rows.filter((g) => g.status === "active" || g.status === "proposed");
  const archived = rows.filter((g) => g.status === "archived");

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <SiteNav variant="solid" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      <main className="max-w-6xl mx-auto px-5 md:px-14 py-10 md:py-14 pb-28 md:pb-14">
        <div className="max-w-2xl mb-10">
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
              Grupper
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

        {active.length === 0 ? (
          <div className="py-12 text-center text-skin-muted">
            Inga grupper än. Var den första att föreslå en nedan.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((g) => (
              <GroupCard key={g.slug} group={g} />
            ))}
          </div>
        )}

        {archived.length > 0 && (
          <div className="mt-14">
            <h2 className="font-serif text-xl font-semibold text-skin-muted mb-4">Arkiverade</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 opacity-80">
              {archived.map((g) => (
                <GroupCard key={g.slug} group={g} />
              ))}
            </div>
          </div>
        )}

        <StartGroupFlow signedIn={!!user} />
      </main>
      <SiteFooter />
      <BottomTools />
    </>
  );
}
