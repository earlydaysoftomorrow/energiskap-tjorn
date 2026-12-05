import { fetchNavPages } from "@/lib/cms/fetchPage";
import { fetchSiteSettings } from "@/lib/cms/fetchSiteSettings";
import { TopNav } from "./TopNav";

interface Props {
  variant?: "transparent" | "solid";
  showDesktopTools?: boolean;
  signedIn?: boolean;
  isAdmin?: boolean;
}

export async function SiteNav(props: Props) {
  const [navPages, settings] = await Promise.all([fetchNavPages(), fetchSiteSettings()]);
  const navLinks = navPages.map((p) => ({
    href: `/tjorn/${p.slug}`,
    label: p.title,
  }));
  return (
    <TopNav
      {...props}
      navLinks={navLinks}
      navTitle={settings.navTitle}
      logoImagePath={settings.logoImagePath}
    />
  );
}
