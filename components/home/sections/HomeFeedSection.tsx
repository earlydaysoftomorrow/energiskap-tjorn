import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { transformedUrl } from "@/lib/media/storage";
import type { PostKind, PostRow, ProfileRow, Visibility } from "@/lib/types/database";
import { parseVisibility } from "@/lib/cms/blocks";

const KIND_LABEL: Record<PostKind, string> = {
  post: "Inlägg",
  activity: "Aktivitet",
  project_update: "Projekt",
  group_update: "Grupp",
};

type FeedPost = Pick<
  PostRow,
  "id" | "kind" | "title" | "body" | "author_id" | "published_at" | "cover_image_path"
> & { visibility: Visibility };

type AuthorInfo = Pick<ProfileRow, "id" | "display_name" | "avatar_url">;

export async function HomeFeedSection({ title, limit = 12 }: { title: string; limit?: number }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, kind, title, body, author_id, published_at, visibility, cover_image_path")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);

  const rows = ((data ?? []) as FeedPost[]).filter(
    (r) => parseVisibility(r.visibility) === "visible",
  );

  // Hämta författarinfo till alla inlägg i ett anrop
  const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
  let authors: Record<string, AuthorInfo> = {};
  if (authorIds.length > 0) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, display_name, avatar_url")
      .in("id", authorIds);
    authors = Object.fromEntries((profs ?? []).map((p) => [p.id, p as AuthorInfo]));
  }

  if (rows.length === 0) {
    return (
      <section className="px-5 md:px-14 py-10 md:py-14">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-serif text-[21px] md:text-[32px] font-semibold text-skin-ink -tracking-[0.3px]">
            {title}
          </h2>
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
            <div className="text-xs tracking-[0.08em] uppercase font-semibold text-skin-sea">
              Flödet
            </div>
            <h2 className="font-serif text-[21px] md:text-[32px] font-semibold text-skin-ink mt-1.5 -tracking-[0.3px]">
              {title}
            </h2>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3 md:gap-6">
          {rows.map((p) => {
            const author = authors[p.author_id];
            const cover = transformedUrl(p.cover_image_path, {
              width: 600, height: 340, resize: "cover",
            });
            return (
              <Link
                key={p.id}
                href={`/inlagg/${p.id}`}
                className="block bg-skin-surface border border-skin-border rounded-[18px] md:rounded-[22px] overflow-hidden no-underline hover:shadow-[0_8px_24px_rgba(20,32,40,0.1)] transition"
              >
                {cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cover}
                    alt=""
                    className="w-full aspect-[16/9] object-cover"
                  />
                )}
                <div className="p-4 md:p-5">
                  <div className="inline-block bg-skin-cream border border-skin-border px-2.5 py-1 rounded-full text-[10.5px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
                    {KIND_LABEL[p.kind]}
                  </div>
                  {p.title && (
                    <h3 className="font-serif text-[17px] md:text-[20px] leading-[1.25] font-semibold text-skin-ink mt-2.5">
                      {p.title}
                    </h3>
                  )}
                  <p className="mt-1.5 text-[13.5px] md:text-[14px] leading-[1.55] text-skin-ink/80 line-clamp-3">
                    {p.body.length > 200 ? p.body.slice(0, 200) + "…" : p.body}
                  </p>
                  <AuthorLine author={author} publishedAt={p.published_at} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function AuthorLine({ author, publishedAt }: { author?: AuthorInfo; publishedAt: string }) {
  const avatarUrl = author?.avatar_url
    ? transformedUrl(author.avatar_url, { width: 48, height: 48, resize: "cover" })
    : null;
  return (
    <div className="mt-3 flex items-center gap-2 text-[11.5px] text-skin-muted">
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatarUrl} alt="" className="w-6 h-6 rounded-full object-cover" />
      ) : author ? (
        <span className="w-6 h-6 rounded-full bg-skin-cream border border-skin-border flex items-center justify-center text-[10px] font-semibold text-skin-ink">
          {author.display_name.slice(0, 1).toUpperCase()}
        </span>
      ) : null}
      {author && <span className="font-medium text-skin-ink">{author.display_name}</span>}
      {author && <span>·</span>}
      <span>
        {new Date(publishedAt).toLocaleDateString("sv-SE", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </span>
    </div>
  );
}
