import Link from "next/link";
import { transformedUrl } from "@/lib/media/storage";
import type { ProjectStatus } from "@/lib/types/database";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: "Planering",
  active: "Pågår",
  paused: "Paus",
  done: "Avslutat",
};

interface Project {
  slug: string;
  title: string;
  summary: string;
  cover_image_path: string | null;
  status: ProjectStatus;
  start_date: string | null;
  hidden?: boolean;
}

export function ProjectCardMasonry({ project }: { project: Project }) {
  const img = transformedUrl(project.cover_image_path, { width: 600, resize: "cover" });
  return (
    <Link
      href={`/tjorn/projekt/${project.slug}`}
      className="block mb-5 break-inside-avoid group no-underline"
    >
      <article
        className={`bg-skin-surface border border-skin-border rounded-[18px] overflow-hidden transition hover:shadow-[0_8px_24px_rgba(20,32,40,0.08)] ${
          project.hidden ? "opacity-60" : ""
        }`}
      >
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className="w-full h-auto block" />
        ) : (
          <div className="w-full h-40 bg-gradient-to-br from-skin-forest to-skin-sea" aria-hidden="true" />
        )}
        <div className="p-4 md:p-5">
          <div className="inline-block bg-skin-cream border border-skin-border px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
            {STATUS_LABEL[project.status]}
            {project.hidden && <span className="ml-1 text-skin-muted">· dold</span>}
          </div>
          <h3 className="mt-2 font-serif text-[19px] font-semibold text-skin-ink leading-[1.25]">
            {project.title}
          </h3>
          {project.summary && (
            <p className="mt-1.5 text-[13.5px] leading-[1.55] text-skin-ink/80">{project.summary}</p>
          )}
        </div>
      </article>
    </Link>
  );
}

export function ProjectCardSquare({ project }: { project: Project }) {
  const img = transformedUrl(project.cover_image_path, { width: 500, height: 500, resize: "cover" });
  return (
    <Link
      href={`/tjorn/projekt/${project.slug}`}
      className="block group no-underline"
    >
      <article
        className={`bg-skin-surface border border-skin-border rounded-[16px] overflow-hidden transition hover:shadow-[0_8px_24px_rgba(20,32,40,0.08)] ${
          project.hidden ? "opacity-60" : ""
        }`}
      >
        <div className="aspect-square relative bg-gradient-to-br from-skin-forest to-skin-sea">
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <div className="inline-block bg-white/90 px-2 py-0.5 rounded-full text-[9.5px] font-semibold text-skin-primary uppercase tracking-[0.04em] mb-1.5">
              {STATUS_LABEL[project.status]}
            </div>
            <h3 className="font-serif text-[15px] md:text-[16px] font-semibold text-white leading-[1.2]">
              {project.title}
            </h3>
          </div>
        </div>
      </article>
    </Link>
  );
}
