"use client";

import { useEffect, useState } from "react";
import { ProjectCardMasonry, ProjectCardSquare } from "./ProjectCard";
import type { ProjectStatus } from "@/lib/types/database";

type Row = {
  slug: string;
  title: string;
  summary: string;
  cover_image_path: string | null;
  status: ProjectStatus;
  start_date: string | null;
  hidden?: boolean;
};

type View = "masonry" | "square";

const STORAGE_KEY = "et-projects-view";

export function ProjectsListing({ rows }: { rows: Row[] }) {
  const [view, setView] = useState<View>("masonry");

  useEffect(() => {
    const stored = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (stored === "masonry" || stored === "square") setView(stored);
  }, []);

  function setViewPersisted(v: View) {
    setView(v);
    try {
      window.localStorage.setItem(STORAGE_KEY, v);
    } catch {}
  }

  if (rows.length === 0) return null;

  return (
    <>
      <div className="flex items-center justify-end gap-1 mb-4" role="group" aria-label="Visa som">
        <button
          onClick={() => setViewPersisted("masonry")}
          aria-pressed={view === "masonry"}
          className={`px-3 py-1.5 rounded-full text-[12px] font-semibold ${
            view === "masonry" ? "bg-skin-ink text-skin-cream" : "text-skin-muted"
          }`}
        >
          Bred
        </button>
        <button
          onClick={() => setViewPersisted("square")}
          aria-pressed={view === "square"}
          className={`px-3 py-1.5 rounded-full text-[12px] font-semibold ${
            view === "square" ? "bg-skin-ink text-skin-cream" : "text-skin-muted"
          }`}
        >
          Kompakt
        </button>
      </div>
      {view === "masonry" ? (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-5">
          {rows.map((p) => (
            <ProjectCardMasonry key={p.slug} project={p} />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {rows.map((p) => (
            <ProjectCardSquare key={p.slug} project={p} />
          ))}
        </div>
      )}
    </>
  );
}
