import { redirect } from "next/navigation";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { NewPageForm } from "@/components/admin/NewPageForm";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";

export const dynamic = "force-dynamic";

export default async function NyaSida() {
  const user = await getUserWithRole();
  if (!user) redirect("/login");
  if (!canEdit(user)) redirect("/");

  return (
    <>
      <AdminBar displayName={user.displayName} />
      <SiteNav variant="solid" showDesktopTools signedIn isAdmin={user.role === "admin"} />
      <main className="max-w-xl mx-auto px-5 md:px-10 py-10 md:py-14">
        <h1 className="font-serif text-4xl font-semibold text-skin-ink -tracking-[0.5px] mb-2">
          Ny sida
        </h1>
        <p className="text-skin-muted mb-8">
          Sidan läggs under <code className="font-mono text-[13px]">/tjorn/&lt;slug&gt;</code> och är
          direkt redigerbar inline.
        </p>
        <NewPageForm />
      </main>
    </>
  );
}
