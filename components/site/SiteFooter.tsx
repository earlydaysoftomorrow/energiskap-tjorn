import { fetchSiteSettings } from "@/lib/cms/fetchSiteSettings";
import { BlockRenderer } from "@/components/cms/BlockRenderer";
import { EditableFooter } from "./EditableFooter";
import { getUserWithRole, canEdit } from "@/lib/auth/getUserWithRole";

export async function SiteFooter() {
  const [settings, user] = await Promise.all([fetchSiteSettings(), getUserWithRole()]);
  const editing = canEdit(user);

  return (
    <footer
      className="mt-20 border-t border-skin-border relative z-10 w-full"
      style={{
        background: settings.footerBackgroundColor ?? "rgba(245, 238, 224, 0.5)",
      }}
    >
      <div className="w-full px-5 md:px-14 py-10 md:py-14 pb-28 md:pb-16">
        {editing ? (
          <EditableFooter initialBlocks={settings.footerBlocks} />
        ) : (
          <div className="footer-content">
            {settings.footerBlocks.map((b) => (
              <BlockRenderer key={b.id} block={b} />
            ))}
          </div>
        )}
        <div className="mt-8 pt-6 border-t border-skin-border text-[12px] text-skin-muted flex items-center justify-between flex-wrap gap-2">
          <span>© {new Date().getFullYear()} {settings.siteName}</span>
          <span>Ideell förening · Tjörns kommun</span>
        </div>
      </div>
    </footer>
  );
}
