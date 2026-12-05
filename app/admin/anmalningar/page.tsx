import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminBar } from "@/components/site/AdminBar";
import { SiteNav } from "@/components/site/SiteNav";
import { createClient } from "@/lib/supabase/server";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";

export const dynamic = "force-dynamic";

interface Params { searchParams: Promise<{ form?: string }> }

export default async function SubmissionsPage({ searchParams }: Params) {
  const user = await getUserWithRole();
  if (!user) redirect("/login");
  if (!canEdit(user)) redirect("/");

  const { form: formId } = await searchParams;

  const supabase = await createClient();
  const { data: forms } = await supabase
    .from("forms")
    .select("id, title")
    .order("title");

  let query = supabase
    .from("form_submissions")
    .select("id, form_id, data, submitter_email, submitter_name, submitted_at, notified_at")
    .order("submitted_at", { ascending: false })
    .limit(200);
  if (formId) query = query.eq("form_id", formId);

  const { data: submissions } = await query;

  return (
    <>
      <AdminBar displayName={user.displayName} />
      <SiteNav variant="solid" showDesktopTools signedIn isAdmin={user.role === "admin"} />
      <main className="max-w-6xl mx-auto px-5 md:px-14 py-10 md:py-14">
        <nav className="mb-6 text-sm text-skin-muted">
          <Link href="/admin" className="text-skin-primary no-underline hover:underline">← Admin</Link>
        </nav>
        <h1 className="font-serif text-4xl font-semibold text-skin-ink -tracking-[0.5px] mb-6">
          Inkomna anmälningar
        </h1>

        <div className="mb-6 flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/anmalningar"
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold no-underline ${
              !formId ? "bg-skin-ink text-skin-cream" : "bg-skin-cream text-skin-ink border border-skin-border"
            }`}
          >
            Alla
          </Link>
          {(forms ?? []).map((f) => (
            <Link
              key={f.id}
              href={`/admin/anmalningar?form=${f.id}`}
              className={`px-3 py-1.5 rounded-full text-[12px] font-semibold no-underline ${
                formId === f.id ? "bg-skin-ink text-skin-cream" : "bg-skin-cream text-skin-ink border border-skin-border"
              }`}
            >
              {f.title}
            </Link>
          ))}
        </div>

        {(submissions ?? []).length === 0 ? (
          <div className="py-16 text-center text-skin-muted">Inga anmälningar än.</div>
        ) : (
          <ul className="flex flex-col gap-3">
            {(submissions ?? []).map((s) => {
              const form = (forms ?? []).find((f) => f.id === s.form_id);
              const dataObj = (s.data ?? {}) as Record<string, unknown>;
              return (
                <li key={s.id} className="bg-skin-surface border border-skin-border rounded-[14px] p-4 md:p-5">
                  <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
                    <div>
                      <div className="text-[11px] font-semibold text-skin-muted uppercase tracking-[0.06em]">
                        {form?.title ?? "Okänt formulär"}
                      </div>
                      <div className="text-[13.5px] font-semibold text-skin-ink">
                        {s.submitter_name || s.submitter_email || "Anonym inlämning"}
                      </div>
                    </div>
                    <div className="text-[11.5px] text-skin-muted">
                      {new Date(s.submitted_at).toLocaleString("sv-SE")}
                      {s.notified_at && <span className="ml-2 text-skin-forest">✓ notifierad</span>}
                    </div>
                  </div>
                  <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                    {Object.entries(dataObj).map(([key, value]) => (
                      <div key={key} className="py-1 border-b border-skin-border/60">
                        <dt className="text-[10.5px] font-semibold text-skin-muted uppercase tracking-[0.04em]">{key}</dt>
                        <dd className="text-[13.5px] text-skin-ink">
                          {Array.isArray(value) ? value.join(", ") : String(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
