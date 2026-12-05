import { redirect } from "next/navigation";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { fetchSiteSettings } from "@/lib/cms/fetchSiteSettings";

export const dynamic = "force-dynamic";

export default async function AdminSettings() {
  const user = await getUserWithRole();
  if (!user) redirect("/login");
  if (!canEdit(user)) redirect("/");

  const settings = await fetchSiteSettings();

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
      </main>
    </>
  );
}
