import Link from "next/link";
import { transformedUrl } from "@/lib/media/storage";
import type { ProjectStatus } from "@/lib/types/database";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planering",
  active: "Pågår",
  paused: "Paus",
  done: "Avslutat",
};

interface Props {
  project: {
    slug: string;
    title: string;
    summary: string;
    cover_image_path: string | null;
    status: ProjectStatus;
    start_date: string | null;
  };
}

export function ProjectCard({ project }: Props) {
  const img = transformedUrl(project.cover_image_path, { width: 600, resize: "cover" });
  return (
    <Link
      href={`/tjorn/projekt/${project.slug}`}
      className="block mb-5 break-inside-avoid group no-underline"
    >
      <article className="bg-skin-surface border border-skin-border rounded-[18px] overflow-hidden transition hover:shadow-[0_8px_24px_rgba(20,32,40,0.08)]">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className="w-full h-auto block" />
        ) : (
          <div className="w-full h-40 bg-gradient-to-br from-skin-forest to-skin-sea" aria-hidden="true" />
        )}
        <div className="p-4 md:p-5">
          <div className="inline-block bg-skin-cream border border-skin-border px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
            {STATUS_LABEL[project.status]}
          </div>
          <h3 className="mt-2 font-serif text-[19px] font-semibold text-skin-ink leading-[1.25]">
            {project.title}
          </h3>
          {project.summary && (
            <p className="mt-1.5 text-[13.5px] leading-[1.55] text-skin-ink/80">
              {project.summary}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}
