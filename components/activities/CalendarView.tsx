import type { ActivityRow } from "@/lib/types/database";

interface Props {
  activities: Pick<ActivityRow, "id" | "title" | "description" | "starts_at" | "ends_at" | "location">[];
}

const WEEKDAYS = ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"];
const MONTHS = [
  "januari","februari","mars","april","maj","juni",
  "juli","augusti","september","oktober","november","december",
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

export function CalendarView({ activities }: Props) {
  const now = Date.now();
  const future = activities
    .filter((a) => new Date(a.ends_at ?? a.starts_at).getTime() >= now)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  if (future.length === 0) {
    return (
      <div className="py-12 text-center text-skin-muted">
        Inga kommande aktiviteter just nu.
      </div>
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
              <div className="font-serif text-3xl font-semibold text-skin-ink">
                {d.getDate()}
              </div>
              <div>
                <div className="text-xs font-semibold text-skin-primary uppercase tracking-[0.06em]">
                  {WEEKDAYS[(d.getDay() + 6) % 7]}
                </div>
                <div className="text-sm text-skin-muted">
                  {MONTHS[d.getMonth()]} {d.getFullYear()}
                </div>
              </div>
            </div>
            <ul className="flex flex-col gap-3">
              {items.map((a) => {
                const t = new Date(a.starts_at);
                const timeLabel = `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
                return (
                  <li
                    key={a.id}
                    className="bg-skin-surface border border-skin-border rounded-[14px] p-4 md:p-5 flex gap-4 items-start"
                  >
                    <div className="flex-shrink-0 font-mono text-sm text-skin-primary font-semibold min-w-[48px]">
                      {timeLabel}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-serif text-[18px] font-semibold text-skin-ink leading-[1.3]">
                        {a.title}
                      </div>
                      {a.location && (
                        <div className="mt-0.5 text-[12.5px] text-skin-muted">{a.location}</div>
                      )}
                      {a.description && (
                        <p className="mt-2 text-[14px] leading-[1.55] text-skin-ink/85">
                          {a.description}
                        </p>
                      )}
                    </div>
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
