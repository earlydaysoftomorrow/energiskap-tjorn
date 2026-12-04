import { notFound } from "next/navigation";
import { TopNav } from "@/components/site/TopNav";
import { BottomTools } from "@/components/site/BottomTools";
import { AdminBar } from "@/components/site/AdminBar";
import { EditablePage } from "@/components/cms/EditablePage";
import { fetchPage } from "@/lib/cms/fetchPage";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";

export const dynamic = "force-dynamic";

export default async function OmForeningen() {
  const [page, user] = await Promise.all([
    fetchPage("om-foreningen"),
    getUserWithRole(),
  ]);
  if (!page) notFound();

  const editing = canEdit(user);

  return (
    <>
      {editing && user && <AdminBar displayName={user.displayName} />}
      <TopNav variant="solid" showDesktopTools />
      <main>
        <EditablePage page={page} canEdit={editing} />
      </main>
      <BottomTools />
    </>
  );
}
