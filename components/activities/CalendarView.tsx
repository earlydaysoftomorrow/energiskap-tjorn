import Link from "next/link";
import { transformedUrl } from "@/lib/media/storage";
import type { ActivityRow } from "@/lib/types/database";

interface Props {
  activities: Pick<
    ActivityRow,
    "id" | "slug" | "title" | "description" | "lead" | "starts_at" | "ends_at" | "location" | "cover_image_path"
  >[];
}

const WEEKDAYS = ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"];
const MONTHS = [
  "januari", "februari", "mars", "april", "maj", "juni",
  "juli", "augusti", "september", "oktober", "november", "december",
];

function groupByDay(acts: Props["activities"]) {
  const map = new Map<string, Props["activities"]>();
  acts.forEach((a) => {
    const d = new Date(a.starts_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const list = map.get(key) ?? [];
    list.push(a);
    map.set(key, list);
  });
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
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

export function CalendarView({ activities }: Props) {
  const now = Date.now();
  const future = activities
    .filter((a) => new Date(a.ends_at ?? a.starts_at).getTime() >= now)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  if (future.length === 0) {
    return (
      <div className="py-12 text-center text-skin-muted">Inga kommande aktiviteter just nu.</div>
    );
  }

  const days = groupByDay(future);

  return (
    <div className="flex flex-col gap-10">
      {days.map(([key, items]) => {
        const d = new Date(items[0].starts_at);
        return (
          <section key={key}>
            <div className="flex items-baseline gap-3 mb-4 pb-3 border-b border-skin-border">
              <div className="font-serif text-3xl font-semibold text-skin-ink">{d.getDate()}</div>
              <div>
                <div className="text-xs font-semibold text-skin-primary uppercase tracking-[0.06em]">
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
                  <div className="bg-skin-surface border border-skin-border rounded-[16px] overflow-hidden flex no-underline hover:shadow-[0_8px_24px_rgba(20,32,40,0.08)] transition">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt=""
                        className="w-32 md:w-48 h-auto object-cover flex-shrink-0 self-stretch"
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
