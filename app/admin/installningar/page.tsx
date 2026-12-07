import { redirect } from "next/navigation";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";
import { HomeSectionsEditor } from "@/components/home/HomeSectionsEditor";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { fetchSiteSettings } from "@/lib/cms/fetchSiteSettings";
import { fetchPage } from "@/lib/cms/fetchPage";
import { defaultHomeSections } from "@/lib/cms/blocks";

export const dynamic = "force-dynamic";

export default async function AdminSettings() {
  const user = await getUserWithRole();
  if (!user) redirect("/login");
  if (!canEdit(user)) redirect("/");

  const [settings, homePage] = await Promise.all([
    fetchSiteSettings(),
    fetchPage("hem"),
  ]);

  const sections = homePage?.homeSections ?? defaultHomeSections();

  return (
    <>
      <AdminBar displayName={user.displayName} />
      <SiteNav variant="solid" showDesktopTools signedIn isAdmin={user.role === "admin"} />
      <main className="max-w-3xl mx-auto px-5 md:px-10 py-10 md:py-14">
        <nav className="mb-6 text-sm text-skin-muted">
          <a href="/admin" className="text-skin-primary no-underline hover:underline">← Admin</a>
        </nav>
        <h1 className="font-serif text-4xl font-semibold text-skin-ink -tracking-[0.5px] mb-8">
          Sajtinställningar
        </h1>

        <SiteSettingsForm initial={settings} />

        {homePage && (
          <section className="mt-10 pt-10 border-t border-skin-border">
            <h2 className="font-serif text-2xl font-semibold text-skin-ink mb-2">
              Startsidans sektioner
            </h2>
            <p className="text-sm text-skin-muted mb-5">
              Ordna och göm sektionerna som visas nedanför heron på startsidan (inläggsflöde,
              projekt, aktiviteter, grupper). Dra för att ändra ordning.
            </p>
            <HomeSectionsEditor pageId={homePage.id} initial={sections} inline />
          </section>
        )}
      </main>
    </>
  );
}
