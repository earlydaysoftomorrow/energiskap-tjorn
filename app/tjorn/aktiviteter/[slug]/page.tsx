import { notFound } from "next/navigation";
import Link from "next/link";
import { TopNav } from "@/components/site/TopNav";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { ActivityHeroCover } from "@/components/activities/ActivityHeroCover";
import { EditableActivityLead } from "@/components/activities/EditableActivityLead";
import { BlockListEditor } from "@/components/cms/BlockListEditor";
import { parseBlocks } from "@/lib/cms/blocks";
import type { ActivityRow } from "@/lib/types/database";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];

export default async function ActivityDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: activity }, user] = await Promise.all([
    supabase
      .from("activities")
      .select("id, slug, title, description, lead, body_blocks, cover_image_path, starts_at, ends_at, location, created_by")
      .eq("slug", slug)
      .maybeSingle(),
    getUserWithRole(),
  ]);

  if (!activity) notFound();

  const a = activity as Pick<
    ActivityRow,
    "id" | "slug" | "title" | "description" | "lead" | "body_blocks" | "cover_image_path" | "starts_at" | "ends_at" | "location" | "created_by"
  >;
  const isOwner = !!(user && a.created_by === user.id);
  const editing = canEdit(user) || isOwner;

  const start = new Date(a.starts_at);
  const dateLabel = `${WEEKDAYS[start.getDay()]} ${start.getDate()} ${start.toLocaleDateString("sv-SE", { month: "long", year: "numeric" })}`;
  const timeLabel = `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")}`;

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <div className="relative z-30">
        <TopNav variant="transparent" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      </div>
      <div className="relative -mt-[88px] md:-mt-[100px]">
        <ActivityHeroCover
          activityId={a.id}
          slug={a.slug ?? ""}
          currentPath={a.cover_image_path}
          canEdit={editing}
        />
      </div>
      <main className="max-w-3xl mx-auto px-5 md:px-10 py-10 pb-28 md:pb-20">
        <nav className="mb-6 text-sm text-skin-muted">
          <Link href="/tjorn/aktiviteter" className="text-skin-primary no-underline hover:underline">
            ← Aktiviteter
          </Link>
        </nav>

        <div className="inline-flex items-center gap-2 bg-skin-ink text-skin-cream px-3 py-1.5 rounded-full text-[12px] font-semibold uppercase tracking-[0.04em]">
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </svg>
          {dateLabel} kl {timeLabel}
        </div>
        <h1 className="mt-3 font-serif text-4xl md:text-5xl font-semibold text-skin-ink -tracking-[0.5px]">
          {a.title}
        </h1>
        {a.location && (
          <div className="mt-2 text-[14px] text-skin-muted">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="inline mr-1 align-[-2px]">
              <path d="M12 2a9 9 0 0 1 9 9c0 6-9 11-9 11S3 17 3 11a9 9 0 0 1 9-9z" stroke="currentColor" strokeWidth="1.6" fill="none" />
              <circle cx="12" cy="11" r="3" stroke="currentColor" strokeWidth="1.6" fill="none" />
            </svg>
            {a.location}
          </div>
        )}

        <EditableActivityLead
          activityId={a.id}
          field="lead"
          initial={a.lead}
          canEdit={editing}
          placeholder="Lägg till en kort ingresstext …"
          className="mt-5 font-serif text-[20px] md:text-[22px] leading-[1.45] text-skin-ink/85"
        />
        <EditableActivityLead
          activityId={a.id}
          field="description"
          initial={a.description}
          canEdit={editing}
          placeholder="Beskriv aktiviteten …"
          className="mt-3 text-[16px] leading-[1.6] text-skin-ink"
        />

        <BlockListEditor
          rowId={a.id}
          table="activities"
          column="body_blocks"
          initial={parseBlocks(a.body_blocks)}
          canEdit={editing}
          uploadPrefix={`aktiviteter/${a.slug ?? a.id}`}
        />
      </main>
      <BottomTools />
    </>
  );
}
