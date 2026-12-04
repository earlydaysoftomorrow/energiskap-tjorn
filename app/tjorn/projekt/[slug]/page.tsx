import { notFound } from "next/navigation";
import Link from "next/link";
import { TopNav } from "@/components/site/TopNav";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { ProjectHeroCover } from "@/components/projects/ProjectHeroCover";
import { EditableSummary } from "@/components/projects/EditableSummary";
import { BlockListEditor } from "@/components/cms/BlockListEditor";
import { parseBlocks } from "@/lib/cms/blocks";
import type { ProjectRow, ProjectStatus } from "@/lib/types/database";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planering",
  active: "Pågår",
  paused: "Paus",
  done: "Avslutat",
};

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: project }, user] = await Promise.all([
    supabase
      .from("projects")
      .select("id, slug, title, summary, body_blocks, cover_image_path, status, start_date, end_date")
      .eq("slug", slug)
      .maybeSingle(),
    getUserWithRole(),
  ]);

  if (!project) notFound();

  const p = project as Pick<
    ProjectRow,
    "id" | "slug" | "title" | "summary" | "body_blocks" | "cover_image_path" | "status" | "start_date" | "end_date"
  >;
  const editing = canEdit(user);

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <div className="relative z-30">
        <TopNav variant="transparent" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      </div>
      {/* Full-bredd hero endast på toppen */}
      <div className="relative -mt-[88px] md:-mt-[100px]">
        <ProjectHeroCover
          projectId={p.id}
          slug={p.slug}
          currentPath={p.cover_image_path}
          canEdit={editing}
        />
      </div>
      <main className="max-w-3xl mx-auto px-5 md:px-10 py-10 pb-28 md:pb-20">
        <nav className="mb-6 text-sm text-skin-muted">
          <Link href="/tjorn/projekt" className="text-skin-primary no-underline hover:underline">
            ← Projekt
          </Link>
        </nav>

        <div className="inline-block bg-skin-cream border border-skin-border px-3 py-1 rounded-full text-[11px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
          {STATUS_LABEL[p.status]}
        </div>
        <h1 className="mt-3 font-serif text-4xl md:text-5xl font-semibold text-skin-ink -tracking-[0.5px]">
          {p.title}
        </h1>

        <EditableSummary
          table="projects"
          rowId={p.id}
          initial={p.summary}
          canEdit={editing}
          placeholder="Lägg till en ingresstext under rubriken …"
          className="mt-4 font-serif text-[20px] md:text-[22px] leading-[1.45] text-skin-ink/85"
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
      <BottomTools />
    </>
  );
}
