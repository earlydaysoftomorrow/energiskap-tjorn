import { notFound } from "next/navigation";
import Link from "next/link";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { EditablePostContent } from "@/components/posts/EditablePostContent";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { transformedUrl } from "@/lib/media/storage";
import { parsePostImages } from "@/lib/cms/blocks";
import type { PostKind, PostRow, ProfileRow } from "@/lib/types/database";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<PostKind, string> = {
  post: "Inlägg",
  activity: "Aktivitet",
  project_update: "Projekt",
  group_update: "Grupp",
};

export default async function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: post }, user] = await Promise.all([
    supabase
      .from("posts")
      .select("id, kind, title, body, author_id, published_at, cover_image_path, images, visibility")
      .eq("id", id)
      .maybeSingle(),
    getUserWithRole(),
  ]);

  if (!post) notFound();
  const p = post as PostRow;

  const isOwner = !!(user && p.author_id === user.id);
  // Ägare kan alltid redigera; dessutom alla inloggade medlemmar (samma princip som aktiviteter).
  const editing = !!user || canEdit(user) || isOwner;

  // Dolt (visibility ≠ visible) och schemalagt in i framtiden visas bara för inloggade.
  const vis = p.visibility;
  const notPublishedYet = new Date(p.published_at).getTime() > Date.now();
  if (!user && (vis !== "visible" || notPublishedYet)) notFound();

  const { data: profileData } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url")
    .eq("id", p.author_id)
    .maybeSingle();
  const author = profileData as Pick<ProfileRow, "id" | "display_name" | "avatar_url"> | null;

  const coverUrl = transformedUrl(p.cover_image_path, { width: 1600, height: 900, resize: "cover" });
  const avatarUrl = author?.avatar_url
    ? transformedUrl(author.avatar_url, { width: 96, height: 96, resize: "cover" })
    : null;
  const images = parsePostImages(p.images);

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <SiteNav variant="solid" showDesktopTools signedIn={!!user} isAdmin={user?.role === "admin"} />

      <main className="max-w-3xl mx-auto px-5 md:px-10 py-8 md:py-12 pb-28 md:pb-14">
        <nav className="mb-4 text-sm text-skin-muted">
          <Link href="/" className="text-skin-primary no-underline hover:underline">
            ← Flödet
          </Link>
        </nav>

        <div className="inline-block bg-skin-cream border border-skin-border px-2.5 py-1 rounded-full text-[11px] font-semibold text-skin-primary uppercase tracking-[0.04em] mb-4">
          {KIND_LABEL[p.kind]}
        </div>

        {coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt=""
            className="w-full aspect-[16/9] object-cover rounded-[18px] border border-skin-border mb-6"
          />
        )}

        <EditablePostContent
          postId={p.id}
          initialTitle={p.title}
          initialBody={p.body}
          canEdit={editing}
        />

        <div className="mt-6 flex items-center gap-3 border-t border-skin-border pt-5">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="w-11 h-11 rounded-full object-cover" />
          ) : author ? (
            <span className="w-11 h-11 rounded-full bg-skin-cream border border-skin-border flex items-center justify-center text-[14px] font-semibold text-skin-ink">
              {author.display_name.slice(0, 1).toUpperCase()}
            </span>
          ) : null}
          <div className="flex-1">
            {author && (
              <div className="text-[14px] font-semibold text-skin-ink">
                {author.display_name}
              </div>
            )}
            <div className="text-[12.5px] text-skin-muted">
              Publicerat{" "}
              {new Date(p.published_at).toLocaleDateString("sv-SE", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              {" kl "}
              {new Date(p.published_at).toLocaleTimeString("sv-SE", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
        </div>

        {images.length > 0 && (
          <section className="mt-8">
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
              {images.map((img, i) => {
                const url = transformedUrl(img.path, { width: 800, height: 600, resize: "cover" });
                return (
                  <figure key={`${img.path}-${i}`}>
                    {url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt={img.alt ?? ""}
                        className="w-full aspect-[4/3] object-cover rounded-[14px] border border-skin-border"
                      />
                    )}
                    {img.caption && (
                      <figcaption className="mt-1.5 text-[12px] text-skin-muted italic">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
      <BottomTools />
    </>
  );
}
