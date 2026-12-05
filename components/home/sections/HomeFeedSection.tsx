import { createClient } from "@/lib/supabase/server";
import type { PostKind, PostRow, Visibility } from "@/lib/types/database";
import { parseVisibility } from "@/lib/cms/blocks";

const KIND_LABEL: Record<PostKind, string> = {
  post: "Inlägg", activity: "Aktivitet",
  project_update: "Projekt", group_update: "Grupp",
};

export async function HomeFeedSection({ title, limit = 12 }: { title: string; limit?: number }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, kind, title, body, author_id, published_at, visibility")
    .order("published_at", { ascending: false })
    .limit(limit);
  const rows = ((data ?? []) as (Pick<PostRow, "id" | "kind" | "title" | "body" | "author_id" | "published_at"> & { visibility: Visibility })[])
    .filter((r) => parseVisibility(r.visibility) === "visible");

  if (rows.length === 0) {
    return (
      <section className="px-5 md:px-14 py-10 md:py-14">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-serif text-[21px] md:text-[32px] font-semibold text-skin-ink -tracking-[0.3px]">{title}</h2>
          <p className="mt-3 text-skin-muted max-w-prose">
            Snart kommer det inlägg här — logga in som medlem för att skriva det första.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="px-5 md:px-14 py-10 md:py-14">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-7 flex-wrap gap-3">
          <div>
            <div className="text-xs tracking-[0.08em] uppercase font-semibold text-skin-sea">Flödet</div>
            <h2 className="font-serif text-[21px] md:text-[32px] font-semibold text-skin-ink mt-1.5 -tracking-[0.3px]">
              {title}
            </h2>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3 md:gap-6">
          {rows.map((p) => (
            <article key={p.id} className="bg-skin-surface border border-skin-border rounded-[18px] md:rounded-[22px] p-4 md:p-5">
              <div className="inline-block bg-skin-cream border border-skin-border px-2.5 py-1 rounded-full text-[10.5px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
                {KIND_LABEL[p.kind]}
              </div>
              {p.title && (
                <h3 className="font-serif text-[17px] md:text-[20px] leading-[1.25] font-semibold text-skin-ink mt-2.5">
                  {p.title}
                </h3>
              )}
              <p className="mt-1.5 text-[13.5px] md:text-[14px] leading-[1.55] text-skin-ink/80">
                {p.body.length > 200 ? p.body.slice(0, 200) + "…" : p.body}
              </p>
              <div className="mt-3 text-[11.5px] text-skin-muted">
                {new Date(p.published_at).toLocaleDateString("sv-SE", { day: "numeric", month: "short", year: "numeric" })}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
