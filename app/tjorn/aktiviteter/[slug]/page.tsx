import { notFound } from "next/navigation";
import Link from "next/link";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { DetailHero } from "@/components/cms/DetailHero";
import { EditableActivityLead } from "@/components/activities/EditableActivityLead";
import { BlockListEditor } from "@/components/cms/BlockListEditor";
import { AdminActions } from "@/components/admin/AdminActions";
import { parseBlocks, parseHeroBox, parseHeroOverlay, parseVisibility } from "@/lib/cms/blocks";
import type { ActivityRow } from "@/lib/types/database";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];

function fmtTime(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatPeriod(startsAt: string, endsAt: string | null): string {
  const start = new Date(startsAt);
  const dateLabel = `${WEEKDAYS[start.getDay()]} ${start.getDate()} ${start.toLocaleDateString("sv-SE", { month: "long", year: "numeric" })}`;
  const startTime = fmtTime(start);
  if (!endsAt) return `${dateLabel} kl ${startTime}`;
  const end = new Date(endsAt);
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();
  if (sameDay) return `${dateLabel} kl ${startTime}–${fmtTime(end)}`;
  const endLabel = `${end.getDate()} ${end.toLocaleDateString("sv-SE", { month: "short" })}`;
  return `${dateLabel} kl ${startTime} → ${endLabel} kl ${fmtTime(end)}`;
}

export default async function ActivityDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: activity }, user] = await Promise.all([
    supabase
      .from("activities")
      .select(
        "id, slug, title, description, lead, body_blocks, cover_image_path, starts_at, ends_at, location, created_by, visibility, hero_box, hero_overlay, hero_height, hero_title_on_image, hero_fade_bottom",
      )
      .eq("slug", slug)
      .maybeSingle(),
    getUserWithRole(),
  ]);

  if (!activity) notFound();

  const a = activity as ActivityRow;
  const isOwner = !!(user && a.created_by === user.id);
  const editing = canEdit(user) || isOwner;
  const visibility = parseVisibility(a.visibility);

  if (!editing && visibility !== "visible") notFound();

  const heroBox = parseHeroBox(a.hero_box);
  const heroOverlay = parseHeroOverlay(a.hero_overlay);

  const periodLabel = formatPeriod(a.starts_at, a.ends_at);

  const titleBlock = (
    <>
      <div className="inline-flex items-center gap-2 bg-skin-ink text-skin-cream px-3 py-1.5 rounded-full text-[12px] font-semibold uppercase tracking-[0.04em]">
        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
          <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
        {periodLabel}
      </div>
      <h1 className="mt-3 font-serif text-4xl md:text-5xl font-semibold -tracking-[0.5px]">{a.title}</h1>
      {a.location && (
        <div className="mt-2 text-[14px] opacity-90">
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="inline mr-1 align-[-2px]">
            <path d="M12 2a9 9 0 0 1 9 9c0 6-9 11-9 11S3 17 3 11a9 9 0 0 1 9-9z" stroke="currentColor" strokeWidth="1.6" fill="none" />
            <circle cx="12" cy="11" r="3" stroke="currentColor" strokeWidth="1.6" fill="none" />
          </svg>
          {a.location}
        </div>
      )}
    </>
  );

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <div className="relative z-30">
        <SiteNav variant="transparent" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />
      </div>
      <div className="relative -mt-[88px] md:-mt-[100px]">
        <DetailHero
          table="activities"
          rowId={a.id}
          coverPath={a.cover_image_path}
          heroBox={heroBox}
          heroOverlay={heroOverlay}
          heroHeight={a.hero_height}
          heroTitleOnImage={a.hero_title_on_image}
          heroFadeBottom={a.hero_fade_bottom}
          canEdit={editing}
          uploadPrefix={`aktiviteter/${a.slug ?? a.id}/omslag`}
          title={titleBlock}
          topMeta={
            <nav className="mb-4 text-sm text-skin-muted">
              <Link href="/tjorn/aktiviteter" className="text-skin-primary no-underline hover:underline">
                ← Aktiviteter
              </Link>
            </nav>
          }
        />
      </div>
      <main className="max-w-3xl mx-auto px-5 md:px-10 pt-6 pb-28 md:pb-20">
        {editing && (
          <div className="mb-4 flex justify-end">
            <AdminActions
              table="activities"
              rowId={a.id}
              currentVisibility={visibility}
              duplicate={{ slug: a.slug, title: a.title }}
              afterDeleteHref="/tjorn/aktiviteter"
              label={a.title}
            />
          </div>
        )}

        <EditableActivityLead
          activityId={a.id}
          field="lead"
          initial={a.lead}
          canEdit={editing}
          placeholder="Lägg till en kort ingresstext …"
          className="mt-2 font-serif text-[20px] md:text-[22px] leading-[1.45] text-skin-ink/85"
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
