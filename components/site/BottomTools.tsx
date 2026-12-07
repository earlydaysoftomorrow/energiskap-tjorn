"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const TOOL_LINKS = [
  {
    href: "/beredskap",
    label: "Beredskap",
    status: "live" as const,
    icon: (
      <>
        <path
          d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="none"
          strokeLinejoin="round"
        />
        <path
          d="M9 12l2 2 4-4"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  {
    href: "/energikarta",
    label: "Energikarta",
    status: "soon" as const,
    icon: (
      <>
        <path
          d="M12 2a9 9 0 0 1 9 9c0 6-9 11-9 11S3 17 3 11a9 9 0 0 1 9-9z"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="none"
        />
        <circle cx="12" cy="11" r="3" stroke="currentColor" strokeWidth="1.6" fill="none" />
      </>
    ),
  },
];

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(href + "/");
}

export function BottomTools() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Appverktyg"
      className="md:hidden fixed bottom-0 left-0 right-0 bg-skin-ink text-skin-cream px-3 pt-2.5 pb-4 flex items-center justify-around gap-1 z-30"
    >
      {TOOL_LINKS.map((l) => {
        const active = isActive(pathname, l.href);
        const isSoon = l.status === "soon";
        const inner = (
          <>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="text-skin-accent">
              {l.icon}
            </svg>
            <span className={`text-[10.5px] ${active ? "font-semibold text-skin-accent" : "font-medium text-skin-cream"}`}>
              {l.label}
              {isSoon && <span className="opacity-70"> · snart</span>}
            </span>
          </>
        );

        if (isSoon) {
          return (
            <div
              key={l.href}
              aria-disabled="true"
              className="flex-1 flex flex-col items-center gap-1 py-2 opacity-45 cursor-not-allowed"
            >
              {inner}
            </div>
          );
        }

        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 flex flex-col items-center gap-1 py-2 no-underline rounded-[12px] ${
              active ? "bg-skin-accent/15" : ""
            }`}
          >
            {inner}
          </Link>
        );
      })}
    </nav>
  );
}
