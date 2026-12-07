"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "./LogoMark";
import { ComposeButton } from "@/components/posts/ComposeButton";
import { NewPageButton } from "./NewPageButton";

export const TOOL_LINKS = [
  { href: "/beredskap",   label: "Beredskaps­analys", blurb: "Hur rustat är ditt hushåll?", status: "live" as const },
  { href: "/energikarta", label: "Tjörns energi­karta", blurb: "Solceller, vindkraft, värme — var finns vad?", status: "soon" as const },
];

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export interface NavLink {
  href: string;
  label: string;
}

interface Props {
  variant?: "transparent" | "solid";
  showDesktopTools?: boolean;
  signedIn?: boolean;
  isAdmin?: boolean;
  navLinks: NavLink[];
  navTitle: string;
  logoImagePath: string | null;
}

export function TopNav({
  variant = "transparent",
  showDesktopTools = false,
  signedIn = false,
  isAdmin = false,
  navLinks,
  navTitle,
  logoImagePath,
}: Props) {
  const pathname = usePathname();
  const [toolsOpen, setToolsOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolsActive = TOOL_LINKS.some((t) => isActive(pathname, t.href));

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  function openTools() {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
    setToolsOpen(true);
  }
  function scheduleClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setToolsOpen(false), 220);
  }

  const navBg = variant === "transparent" ? "bg-white/0" : "bg-skin-cream border-b border-skin-border";

  // Split nav title: "Energiskap Tjörn" → "Energiskap" + "Tjörn" for the 2-line mobile logo
  const titleParts = navTitle.trim().split(/\s+/);
  const firstLine = titleParts.length > 1 ? titleParts.slice(0, -1).join(" ") : navTitle;
  const secondLine = titleParts.length > 1 ? titleParts[titleParts.length - 1] : null;

  return (
    <header className={`${navBg} relative z-20 w-full`} aria-label="Huvudnavigation">
      {/* Mobile */}
      <div className="md:hidden flex items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5 text-skin-ink no-underline">
          <LogoMark size={36} customLogoPath={logoImagePath} />
          <span className="font-serif font-semibold leading-none text-[19px] -tracking-[0.2px]">
            {secondLine ? (
              <>
                {firstLine}<br />
                <span className="text-skin-sea">{secondLine}</span>
              </>
            ) : (
              firstLine
            )}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {signedIn && <NewPageButton compact />}
          {signedIn && <ComposeButton compact />}
          <button aria-label="Meny" className="w-10 h-10 rounded-full bg-white/65 backdrop-blur flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18M3 12h18M3 18h18" stroke="#142028" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <nav aria-label="Innehåll" className="md:hidden px-5 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
        {navLinks.map((l) => {
          const active = isActive(pathname, l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`px-3.5 py-2 rounded-full text-[13px] whitespace-nowrap no-underline ${
                active ? "bg-skin-ink text-skin-cream font-semibold" : "bg-white/80 backdrop-blur text-skin-ink font-medium"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>

      {/* Desktop */}
      <div className="hidden md:flex items-center justify-between px-14 pt-6">
        <Link href="/" className="flex items-center gap-3.5 text-skin-ink no-underline">
          <LogoMark size={52} customLogoPath={logoImagePath} />
          <span className="font-serif font-semibold text-[24px] leading-none -tracking-[0.3px]">
            {navTitle}
          </span>
        </Link>

        <nav aria-label="Huvudmeny" className="flex items-center gap-1 bg-white/72 backdrop-blur-sm p-1.5 rounded-full relative">
          {navLinks.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`px-[18px] py-2.5 rounded-full text-sm no-underline ${
                  active ? "bg-skin-ink text-skin-cream font-semibold" : "text-skin-ink font-medium hover:bg-white/60"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
          {showDesktopTools && (
            <div className="relative" onMouseEnter={openTools} onMouseLeave={scheduleClose}>
              <button
                onClick={() => (toolsOpen ? setToolsOpen(false) : openTools())}
                aria-expanded={toolsOpen}
                aria-haspopup="menu"
                className={`px-[18px] py-2.5 rounded-full text-sm flex items-center gap-1.5 ${
                  toolsActive ? "bg-skin-ink text-skin-cream font-semibold" : "text-skin-ink font-medium hover:bg-white/60"
                }`}
              >
                Verktyg
                <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" className={toolsOpen ? "rotate-180 transition" : "transition"}>
                  <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {toolsOpen && (
                <>
                  <div className="absolute top-full right-0 w-full h-3" aria-hidden="true" />
                  <div
                    role="menu"
                    onMouseEnter={openTools}
                    onMouseLeave={scheduleClose}
                    className="absolute top-full right-0 mt-3 w-[360px] bg-white border border-skin-border rounded-[18px] p-2 shadow-[0_20px_40px_rgba(20,32,40,0.14)] z-30"
                  >
                    {TOOL_LINKS.map((t) => {
                      const isSoon = t.status === "soon";
                      const inner = (
                        <>
                          <div className={`w-9 h-9 rounded-[10px] bg-skin-ink flex items-center justify-center flex-shrink-0 ${isSoon ? "opacity-50" : ""}`}>
                            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z" stroke="#E8A33D" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
                            </svg>
                          </div>
                          <div className={isSoon ? "opacity-60" : undefined}>
                            <div className="text-[13.5px] font-semibold text-skin-ink flex items-center gap-2">
                              {t.label}
                              {isSoon && (
                                <span className="text-[10px] font-semibold uppercase tracking-wider bg-skin-cream border border-skin-border px-1.5 py-0.5 rounded-full text-skin-muted">
                                  Snart
                                </span>
                              )}
                            </div>
                            <div className="text-[11.5px] text-skin-muted mt-0.5 leading-[1.4]">{t.blurb}</div>
                          </div>
                        </>
                      );
                      if (isSoon) {
                        return (
                          <div
                            key={t.href}
                            role="menuitem"
                            aria-disabled="true"
                            className="flex items-start gap-3 p-3 rounded-[12px] cursor-not-allowed"
                          >
                            {inner}
                          </div>
                        );
                      }
                      return (
                        <Link
                          key={t.href}
                          href={t.href}
                          role="menuitem"
                          className="flex items-start gap-3 p-3 rounded-[12px] no-underline hover:bg-skin-cream"
                        >
                          {inner}
                        </Link>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {signedIn && <NewPageButton />}
          {signedIn && <ComposeButton />}
          {isAdmin && (
            <Link
              href="/admin"
              aria-current={isActive(pathname, "/admin") ? "page" : undefined}
              className={`px-4 py-2.5 rounded-full text-[13.5px] font-semibold no-underline ${
                isActive(pathname, "/admin")
                  ? "bg-skin-ink text-skin-cream border-[1.5px] border-skin-ink"
                  : "border-[1.5px] border-skin-ink text-skin-ink"
              }`}
            >
              Admin
            </Link>
          )}
          {!signedIn && (
            <>
              <Link href="/bli-medlem" className="site-btn site-btn-secondary">
                Bli medlem
              </Link>
              <Link href="/login" className="site-btn">
                Logga in
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
