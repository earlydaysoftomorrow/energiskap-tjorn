import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { PageListRow } from "@/components/admin/PageListRow";
import { MyProfileSettings } from "@/components/admin/MyProfileSettings";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await getUserWithRole();
  if (!user) redirect("/login");
  if (!canEdit(user)) redirect("/");

  const supabase = await createClient();
  const [{ data: pages }, { data: projects }, { data: groups }, { data: profiles }, { data: myProfile }] =
    await Promise.all([
      supabase.from("pages").select("slug, title, updated_at, visibility, in_nav, nav_order").order("title"),
      supabase.from("projects").select("slug, title, status, updated_at, visibility").order("updated_at", { ascending: false }),
      supabase.from("groups").select("slug, title, status, updated_at, visibility").order("updated_at", { ascending: false }),
      supabase.from("profiles").select("id, display_name, role").order("display_name"),
      supabase.from("profiles").select("id, display_name, avatar_url").eq("id", user.id).maybeSingle(),
    ]);

  // Sortera nav-poster efter nav_order för reorder-logiken
  const navPages = (pages ?? [])
    .filter((p) => p.in_nav)
    .sort((a, b) => {
      const ao = a.nav_order ?? 999;
      const bo = b.nav_order ?? 999;
      if (ao !== bo) return ao - bo;
      return a.title.localeCompare(b.title, "sv");
    });
  function navInfo(slug: string) {
    const idx = navPages.findIndex((p) => p.slug === slug);
    const prev = idx > 0 ? navPages[idx - 1] : null;
    const next = idx >= 0 && idx < navPages.length - 1 ? navPages[idx + 1] : null;
    return {
      navIndex: idx,
      navCount: navPages.length,
      prevNavSlug: prev?.slug ?? null,
      prevNavOrder: prev?.nav_order ?? null,
      nextNavSlug: next?.slug ?? null,
      nextNavOrder: next?.nav_order ?? null,
    };
  }

  return (
    <>
      <AdminBar displayName={user.displayName} />
      <SiteNav variant="solid" showDesktopTools signedIn isAdmin={user.role === "admin"} />
      <main className="max-w-5xl mx-auto px-5 md:px-14 py-10 md:py-14 pb-28 md:pb-14">
        <div className="flex items-end justify-between mb-8 flex-wrap gap-3">
          <h1 className="font-serif text-4xl md:text-5xl font-semibold text-skin-ink -tracking-[0.5px]">
            Admin
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/admin/anmalningar"
              className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-skin-ink text-skin-ink rounded-full text-[13px] font-semibold no-underline"
            >
              Anmälningar
            </Link>
            <Link
              href="/admin/formular"
              className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-skin-ink text-skin-ink rounded-full text-[13px] font-semibold no-underline"
            >
              Formulär
            </Link>
            <Link
              href="/admin/installningar"
              className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-skin-ink text-skin-ink rounded-full text-[13px] font-semibold no-underline"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" fill="none" />
                <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              Sajtinställningar
            </Link>
          </div>
        </div>

        {myProfile && (
          <div className="mb-5">
            <MyProfileSettings
              userId={user.id}
              initialDisplayName={myProfile.display_name}
              initialAvatarPath={myProfile.avatar_url ?? null}
            />
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-xl font-semibold text-skin-ink">Sidor</h2>
              <Link
                href="/admin/ny-sida"
                className="px-3.5 py-1.5 bg-skin-ink text-skin-cream rounded-full text-[12px] font-semibold no-underline"
              >
                + Ny sida
              </Link>
            </div>
            <ul className="divide-y divide-skin-border">
              {(pages ?? []).map((p) => {
                const info = navInfo(p.slug);
                return (
                  <PageListRow
                    key={p.slug}
                    slug={p.slug}
                    title={p.title}
                    visibility={p.visibility}
                    inNav={p.in_nav ?? false}
                    navOrder={p.nav_order ?? null}
                    navIndex={info.navIndex}
                    navCount={info.navCount}
                    prevNavSlug={info.prevNavSlug}
                    prevNavOrder={info.prevNavOrder}
                    nextNavSlug={info.nextNavSlug}
                    nextNavOrder={info.nextNavOrder}
                  />
                );
              })}
            </ul>
            <p className="mt-3 text-[11.5px] text-skin-muted leading-[1.5]">
              Klicka på <span className="font-semibold">meny</span>-knappen för att visa/dölja
              sidan i toppmenyn. Även de prekonfigurerade sidorna (Om föreningen, Projekt, Grupper,
              Aktiviteter) går att dölja här.
            </p>
          </section>

          <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-xl font-semibold text-skin-ink">Projekt</h2>
              <Link
                href="/tjorn/projekt"
                className="text-[12px] text-skin-muted font-medium no-underline hover:text-skin-ink"
              >
                Visa alla →
              </Link>
            </div>
            <ul className="divide-y divide-skin-border">
              {(projects ?? []).slice(0, 10).map((p) => (
                <li key={p.slug} className="py-2.5 flex items-center justify-between gap-3">
                  <Link href={`/tjorn/projekt/${p.slug}`} className="text-skin-ink font-medium no-underline hover:underline flex-1 truncate">
                    {p.title}
                  </Link>
                  <span className="text-[11px] text-skin-muted">
                    {p.visibility !== "visible" ? p.visibility : p.status}
                  </span>
                </li>
              ))}
              {(projects ?? []).length === 0 && (
                <li className="py-4 text-sm text-skin-muted">Inga projekt än.</li>
              )}
            </ul>
          </section>

          <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-xl font-semibold text-skin-ink">Grupper</h2>
              <Link href="/tjorn/grupper" className="text-[12px] text-skin-muted font-medium no-underline hover:text-skin-ink">
                Visa alla →
              </Link>
            </div>
            <ul className="divide-y divide-skin-border">
              {(groups ?? []).slice(0, 10).map((g) => (
                <li key={g.slug} className="py-2.5 flex items-center justify-between gap-3">
                  <Link href={`/tjorn/grupper/${g.slug}`} className="text-skin-ink font-medium no-underline hover:underline flex-1 truncate">
                    {g.title}
                  </Link>
                  <span className="text-[11px] text-skin-muted">
                    {g.visibility !== "visible" ? g.visibility : g.status}
                  </span>
                </li>
              ))}
              {(groups ?? []).length === 0 && (
                <li className="py-4 text-sm text-skin-muted">Inga grupper än.</li>
              )}
            </ul>
          </section>

          <section className="bg-skin-surface border border-skin-border rounded-[18px] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-xl font-semibold text-skin-ink">Medlemmar</h2>
              <span className="text-[11px] text-skin-muted">{(profiles ?? []).length} st</span>
            </div>
            <ul className="divide-y divide-skin-border">
              {(profiles ?? []).slice(0, 10).map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-skin-ink font-medium flex-1 truncate">{p.display_name}</span>
                  <span className="text-[11px] text-skin-muted font-mono">{p.role}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11.5px] text-skin-muted leading-[1.5]">
              Rolländringar görs tills vidare via SQL.
            </p>
          </section>
        </div>
      </main>
      <BottomTools />
    </>
  );
}
