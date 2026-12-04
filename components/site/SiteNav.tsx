import { fetchNavPages } from "@/lib/cms/fetchPage";
import { TopNav } from "./TopNav";

interface Props {
  variant?: "transparent" | "solid";
  showDesktopTools?: boolean;
  signedIn?: boolean;
  isAdmin?: boolean;
}

/**
 * Server wrapper som hämtar aktuella navigationssidor från databasen och
 * skickar dem vidare till TopNav (client).
 */
export async function SiteNav(props: Props) {
  const navPages = await fetchNavPages();
  const navLinks = navPages.map((p) => ({
    href: `/tjorn/${p.slug}`,
    label: p.title,
  }));
  return <TopNav {...props} navLinks={navLinks} />;
}
