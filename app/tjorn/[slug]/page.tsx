import { notFound } from "next/navigation";
import { TopNav } from "@/components/site/TopNav";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { EditablePage } from "@/components/cms/EditablePage";
import { fetchPage } from "@/lib/cms/fetchPage";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";

export const dynamic = "force-dynamic";

// Sidor med egna rutter (projekt/grupper/aktiviteter m.m.) fångas INTE av
// den här handlern — de vinner i Next.js router före en dynamisk [slug].
// Alla CMS-skapade sidor och "om-foreningen" går däremot via denna.
const RESERVED = new Set(["projekt", "grupper", "aktiviteter"]);

export default async function TjornSlug({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (RESERVED.has(slug)) notFound();

  const [page, user] = await Promise.all([fetchPage(slug), getUserWithRole()]);
  if (!page) notFound();

  const editing = canEdit(user);

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <TopNav
        variant="solid"
        showDesktopTools
        signedIn={!!user}
        isAdmin={user?.role === "admin"}
      />
      <main>
        <EditablePage page={page} canEdit={editing} />
      </main>
      <BottomTools />
    </>
  );
}
