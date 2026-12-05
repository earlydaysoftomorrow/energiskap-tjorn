import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CalendarView } from "@/components/activities/CalendarView";
import { parseVisibility } from "@/lib/cms/blocks";
import type { ActivityRow, Visibility } from "@/lib/types/database";

export async function HomeActivitiesSection({ title, limit = 4 }: { title: string; limit?: number }) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data } = await supabase
    .from("activities")
    .select("id, slug, title, description, lead, starts_at, ends_at, location, cover_image_path, visibility")
    .gte("starts_at", now)
    .order("starts_at", { ascending: true })
    .limit(limit * 2);

  const rows = ((data ?? []) as (Pick<ActivityRow, "id" | "slug" | "title" | "description" | "lead" | "starts_at" | "ends_at" | "location" | "cover_image_path"> & { visibility: Visibility })[])
    .filter((r) => parseVisibility(r.visibility) === "visible")
    .slice(0, limit);

  if (rows.length === 0) return null;

  return (
    <section className="px-5 md:px-14 py-10 md:py-14">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-7 flex-wrap gap-3">
          <div>
            <div className="text-xs tracking-[0.08em] uppercase font-semibold text-skin-accent">Kalendern</div>
            <h2 className="font-serif text-[21px] md:text-[32px] font-semibold text-skin-ink mt-1.5 -tracking-[0.3px]">
              {title}
            </h2>
          </div>
          <Link href="/tjorn/aktiviteter" className="text-[13px] font-semibold text-skin-primary no-underline hover:underline">
            Hela kalendern →
          </Link>
        </div>
        <div className="max-w-3xl mx-auto">
          <CalendarView activities={rows} />
        </div>
      </div>
    </section>
  );
}
