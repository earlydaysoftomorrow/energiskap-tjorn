"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { transformedUrl } from "@/lib/media/storage";
import type { ActivityRow } from "@/lib/types/database";

type Activity = Pick<
  ActivityRow,
  "id" | "slug" | "title" | "description" | "lead" | "starts_at" | "ends_at" | "location" | "cover_image_path"
>;

interface Props {
  activities: Activity[];
}

const WEEKDAYS = ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"];
const MONTHS = [
  "januari", "februari", "mars", "april", "maj", "juni",
  "juli", "augusti", "september", "oktober", "november", "december",
];

function groupByDay(acts: Activity[]) {
  const map = new Map<string, Activity[]>();
  acts.forEach((a) => {
    const d = new Date(a.starts_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const list = map.get(key) ?? [];
    list.push(a);
    map.set(key, list);
  });
  return Array.from(map.entries());
}

function fmtTime(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function periodLabel(startsAt: string, endsAt: string | null): string {
  const s = new Date(startsAt);
  if (!endsAt) return fmtTime(s);
  const e = new Date(endsAt);
  const sameDay =
    s.getFullYear() === e.getFullYear() &&
    s.getMonth() === e.getMonth() &&
    s.getDate() === e.getDate();
  if (sameDay) return `${fmtTime(s)}–${fmtTime(e)}`;
  return `${fmtTime(s)} → ${e.getDate()}/${e.getMonth() + 1} ${fmtTime(e)}`;
}

type Tab = "upcoming" | "past";

export function CalendarViewTabbed({ activities }: Props) {
  const [tab, setTab] = useState<Tab>("upcoming");

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    const upcoming = activities
      .filter((a) => new Date(a.ends_at ?? a.starts_at).getTime() >= now)
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    const past = activities
      .filter((a) => new Date(a.ends_at ?? a.starts_at).getTime() < now)
      .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()); // nyast först
    return { upcoming, past };
  }, [activities]);

  const items = tab === "upcoming" ? upcoming : past;

  return (
    <div>
      {/* Tabs */}
      <div role="tablist" aria-label="Aktivitetsflikar"
        className="inline-flex p-1 bg-skin-surface border border-skin-border rounded-full mb-6">
        <button
          role="tab"
          aria-selected={tab === "upcoming"}
          onClick={() => setTab("upcoming")}
          className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
            tab === "upcoming"
              ? "bg-skin-ink text-skin-cream"
              : "text-skin-ink hover:bg-skin-cream"
          }`}
        >
          Kommande <span className="opacity-70 ml-1">({upcoming.length})</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "past"}
          onClick={() => setTab("past")}
          className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
            tab === "past"
              ? "bg-skin-ink text-skin-cream"
              : "text-skin-ink hover:bg-skin-cream"
          }`}
        >
          Genomförda <span className="opacity-70 ml-1">({past.length})</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center text-skin-muted">
          {tab === "upcoming" ? "Inga kommande aktiviteter just nu." : "Inga genomförda aktiviteter än."}
        </div>
      ) : (
        <ActivityList items={items} dim={tab === "past"} />
      )}
    </div>
  );
}

function ActivityList({ items, dim }: { items: Activity[]; dim: boolean }) {
  const days = groupByDay(items);

  return (
    <div className="flex flex-col gap-10">
      {days.map(([key, items]) => {
        const d = new Date(items[0].starts_at);
        return (
          <section key={key}>
            <div className="flex items-baseline gap-3 mb-4 pb-3 border-b border-skin-border">
              <div className={`font-serif text-3xl font-semibold text-skin-ink ${dim ? "opacity-70" : ""}`}>
                {d.getDate()}
              </div>
              <div>
                <div className={`text-xs font-semibold text-skin-primary uppercase tracking-[0.06em] ${dim ? "opacity-70" : ""}`}>
                  {WEEKDAYS[(d.getDay() + 6) % 7]}
                </div>
                <div className="text-sm text-skin-muted">
                  {MONTHS[d.getMonth()]} {d.getFullYear()}
                </div>
              </div>
            </div>
            <ul className="flex flex-col gap-4">
              {items.map((a) => {
                const cover = transformedUrl(a.cover_image_path, { width: 480, height: 320, resize: "cover" });
                const body = (
                  <div className={`bg-skin-surface border border-skin-border rounded-[16px] overflow-hidden flex no-underline hover:shadow-[0_8px_24px_rgba(20,32,40,0.08)] transition ${dim ? "opacity-85" : ""}`}>
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt=""
                        className={`w-32 md:w-48 h-auto object-cover flex-shrink-0 self-stretch ${dim ? "grayscale-[25%]" : ""}`}
                      />
                    )}
                    <div className="flex-1 min-w-0 p-4 md:p-5">
                      <div className="font-mono text-[11.5px] text-skin-primary font-semibold mb-1.5">
                        {periodLabel(a.starts_at, a.ends_at)}
                      </div>
                      <div className="font-serif text-[18px] md:text-[20px] font-semibold text-skin-ink leading-[1.3]">
                        {a.title}
                      </div>
                      {a.location && (
                        <div className="mt-1 text-[12.5px] text-skin-muted">{a.location}</div>
                      )}
                      {(a.lead || a.description) && (
                        <p className="mt-2 text-[14px] leading-[1.55] text-skin-ink/85 line-clamp-2">
                          {a.lead || a.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
                return (
                  <li key={a.id}>
                    {a.slug ? (
                      <Link href={`/tjorn/aktiviteter/${a.slug}`} className="no-underline block">
                        {body}
                      </Link>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
