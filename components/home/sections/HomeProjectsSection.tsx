import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProjectCardSquare } from "@/components/projects/ProjectCard";
import { parseVisibility } from "@/lib/cms/blocks";
import type { ProjectStatus, Visibility } from "@/lib/types/database";

type Row = {
  slug: string; title: string; summary: string;
  cover_image_path: string | null; status: ProjectStatus;
  start_date: string | null; visibility: Visibility;
};

export async function HomeProjectsSection({ title, limit = 6 }: { title: string; limit?: number }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("slug, title, summary, cover_image_path, status, start_date, visibility")
    .order("updated_at", { ascending: false })
    .limit(limit * 2);

  const rows = ((data ?? []) as Row[])
    .filter((r) => parseVisibility(r.visibility) === "visible")
    .slice(0, limit);

  if (rows.length === 0) return null;

  return (
    <section className="px-5 md:px-14 py-10 md:py-14 bg-skin-cream/40">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-7 flex-wrap gap-3">
          <div>
            <div className="text-xs tracking-[0.08em] uppercase font-semibold text-skin-forest">Projekt</div>
            <h2 className="font-serif text-[21px] md:text-[32px] font-semibold text-skin-ink mt-1.5 -tracking-[0.3px]">
              {title}
            </h2>
          </div>
          <Link href="/tjorn/projekt" className="text-[13px] font-semibold text-skin-primary no-underline hover:underline">
            Alla projekt →
          </Link>
        </div>
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {rows.map((p) => (
            <ProjectCardSquare key={p.slug} project={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
