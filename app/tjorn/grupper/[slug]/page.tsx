import { notFound } from "next/navigation";
import Link from "next/link";
import { TopNav } from "@/components/site/TopNav";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { GroupCover } from "@/components/groups/GroupCover";
import { EditableGroupBody } from "@/components/groups/EditableGroupBody";
import { parseBlocks } from "@/lib/cms/blocks";
import type { GroupRow, GroupKind } from "@/lib/types/database";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<GroupKind, string> = {
  energigemenskap: "Energigemenskap",
  arbetsgrupp: "Arbetsgrupp",
  natverk: "Nätverk",
  annat: "Grupp",
};

export default async function GroupDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: group }, user] = await Promise.all([
    supabase
      .from("groups")
      .select("id, slug, title, summary, body_blocks, cover_image_path, kind, status, contact_email, created_by")
      .eq("slug", slug)
      .maybeSingle(),
    getUserWithRole(),
  ]);

  if (!group) notFound();

  const g = group as Pick<
    GroupRow,
    "id" | "slug" | "title" | "summary" | "body_blocks" | "cover_image_path" | "kind" | "status" | "contact_email" | "created_by"
  >;
  const isOwner = user && g.created_by === user.id;
  const editing = canEdit(user) || isOwner;

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <TopNav variant="solid" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      <main className="max-w-3xl mx-auto px-5 md:px-10 py-10 md:py-14 pb-28 md:pb-14">
        <nav className="mb-6 text-sm text-skin-muted">
          <Link href="/tjorn/grupper" className="text-skin-primary no-underline hover:underline">
            ← Grupper
          </Link>
        </nav>

        <GroupCover groupId={g.id} slug={g.slug} currentPath={g.cover_image_path} canEdit={!!editing} />

        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-block bg-skin-cream border border-skin-border px-3 py-1 rounded-full text-[11px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
            {KIND_LABEL[g.kind]}
          </span>
          {g.status === "proposed" && (
            <span className="inline-block bg-skin-accent/20 border border-skin-accent/60 px-3 py-1 rounded-full text-[11px] font-semibold text-skin-ink">
              Föreslagen — väntar på att andra ska gå med
            </span>
          )}
        </div>
        <h1 className="mt-3 font-serif text-4xl md:text-5xl font-semibold text-skin-ink -tracking-[0.5px]">
          {g.title}
        </h1>
        {g.summary && (
          <p className="mt-3 text-[17px] leading-[1.55] text-skin-ink/85">{g.summary}</p>
        )}
        {g.contact_email && (
          <p className="mt-3 text-[14px] text-skin-muted">
            Kontakt:{" "}
            <a href={`mailto:${g.contact_email}`} className="text-skin-primary">
              {g.contact_email}
            </a>
          </p>
        )}

        <EditableGroupBody
          groupId={g.id}
          initialBlocks={parseBlocks(g.body_blocks)}
          canEdit={!!editing}
        />
      </main>
      <BottomTools />
    </>
  );
}
