import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";
import { FormsListClient } from "@/components/admin/FormsListClient";

export const dynamic = "force-dynamic";

export default async function FormsAdminPage() {
  const user = await getUserWithRole();
  if (!user) redirect("/login");
  if (!canEdit(user)) redirect("/");

  const supabase = await createClient();
  const { data } = await supabase
    .from("forms")
    .select("id, slug, title, notification_email, updated_at")
    .order("updated_at", { ascending: false });

  // Antal anmälningar per formulär
  const { data: counts } = await supabase
    .from("form_submissions")
    .select("form_id");

  const countMap = new Map<string, number>();
  for (const s of counts ?? []) {
    countMap.set(s.form_id, (countMap.get(s.form_id) ?? 0) + 1);
  }

  const forms = (data ?? []).map((f) => ({
    ...f,
    submission_count: countMap.get(f.id) ?? 0,
  }));

  return (
    <>
      <AdminBar displayName={user.displayName} />
      <SiteNav variant="solid" showDesktopTools signedIn isAdmin={user.role === "admin"} />
      <main className="max-w-5xl mx-auto px-5 md:px-14 py-10 md:py-14">
        <nav className="mb-6 text-sm text-skin-muted">
          <Link href="/admin" className="text-skin-primary no-underline hover:underline">← Admin</Link>
        </nav>
        <div className="flex items-end justify-between mb-8 flex-wrap gap-3">
          <h1 className="font-serif text-4xl font-semibold text-skin-ink -tracking-[0.5px]">
            Formulär
          </h1>
        </div>
        <p className="text-[14px] text-skin-muted leading-[1.6] mb-6 max-w-prose">
          Återanvändbara anmälnings- och kontaktformulär. Lägg till ett formulär på
          en sida genom att skapa ett <b>Formulär-block</b> i sidans block-editor
          och välja ett formulär härifrån.
        </p>
        <FormsListClient initial={forms} />
      </main>
    </>
  );
}
