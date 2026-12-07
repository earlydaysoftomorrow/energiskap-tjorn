import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CalendarViewTabbed } from "@/components/activities/CalendarViewTabbed";
import { NewActivityButton } from "@/components/activities/NewActivityButton";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { fetchPage } from "@/lib/cms/fetchPage";
import { EditableText } from "@/components/cms/EditableText";
import { findBlock, parseVisibility, type HeadingBlock, type ParagraphBlock } from "@/lib/cms/blocks";
import type { ActivityRow, Visibility } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AktiviteterPage() {
  const supabase = await createClient();
  const [{ data: activities }, user, page] = await Promise.all([
    supabase
      .from("activities")
      .select("id, slug, title, description, lead, starts_at, ends_at, location, cover_image_path, visibility")
      .order("starts_at", { ascending: true }),
    getUserWithRole(),
    fetchPage("aktiviteter"),
  ]);

  const editing = canEdit(user);
  const rows = ((activities ?? []) as (Pick<
    ActivityRow,
    "id" | "slug" | "title" | "description" | "lead" | "starts_at" | "ends_at" | "location" | "cover_image_path"
  > & { visibility: Visibility })[]).filter((r) => editing || parseVisibility(r.visibility) === "visible");

  const title = page ? findBlock<HeadingBlock>(page.blocks, "akt-h1") : null;
  const lead = page ? findBlock<ParagraphBlock>(page.blocks, "akt-lead") : null;

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <SiteNav variant="solid" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      <main className="max-w-3xl mx-auto px-5 md:px-10 py-10 md:py-14 pb-28 md:pb-14">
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
                Aktiviteter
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
          {user && <NewActivityButton />}
        </div>

        <CalendarViewTabbed activities={rows} />
      </main>
      <SiteFooter />
      <BottomTools />
    </>
  );
}
