import { TopNav } from "@/components/site/TopNav";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { Hero } from "@/components/home/Hero";
import { Feed } from "@/components/home/Feed";
import { fetchPage } from "@/lib/cms/fetchPage";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { DEFAULT_HERO_BOX, DEFAULT_HERO_OVERLAY } from "@/lib/cms/blocks";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [page, user] = await Promise.all([fetchPage("hem"), getUserWithRole()]);
  const editing = canEdit(user);

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <main>
        <div className="relative">
          <TopNav
            variant="transparent"
            showDesktopTools
            signedIn={!!user}
            isAdmin={user?.role === "admin"}
          />
          <Hero
            pageId={page?.id ?? ""}
            blocks={page?.blocks ?? []}
            heroImagePath={page?.heroImagePath ?? null}
            heroBox={page?.heroBox ?? DEFAULT_HERO_BOX}
            heroOverlay={page?.heroOverlay ?? DEFAULT_HERO_OVERLAY}
            canEdit={editing}
          />
        </div>
        <Feed />
      </main>
      <BottomTools />
    </>
  );
}
