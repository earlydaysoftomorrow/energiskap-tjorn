import Link from "next/link";
import { LogoMark } from "./LogoMark";
import { ComposeButton } from "@/components/posts/ComposeButton";

export const MAIN_LINKS = [
  { href: "/tjorn/om-foreningen", label: "Om föreningen" },
  { href: "/tjorn/projekt", label: "Projekt" },
  { href: "/tjorn/grupper", label: "Grupper" },
  { href: "/tjorn/aktiviteter", label: "Aktiviteter" },
];

interface Props {
  variant?: "transparent" | "solid";
  showDesktopTools?: boolean;
  signedIn?: boolean;
  isAdmin?: boolean;
}

export function TopNav({
  variant = "transparent",
  showDesktopTools = false,
  signedIn = false,
  isAdmin = false,
}: Props) {
  const navBg =
    variant === "transparent"
      ? "bg-white/0"
      : "bg-skin-cream border-b border-skin-border";

  return (
    <header className={`${navBg} relative z-20 w-full`} aria-label="Huvudnavigation">
      {/* Mobile */}
      <div className="md:hidden flex items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5 text-skin-ink no-underline">
          <LogoMark size={36} />
          <span className="font-serif font-semibold leading-none text-[19px] -tracking-[0.2px]">
            Energiskap<br />
            <span className="text-skin-sea">Tjörn</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {signedIn && <ComposeButton compact />}
          <button
            aria-label="Meny"
            className="w-10 h-10 rounded-full bg-white/65 backdrop-blur flex items-center justify-center"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18M3 12h18M3 18h18" stroke="#142028" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <nav
        aria-label="Innehåll"
        className="md:hidden px-5 pb-3 flex gap-2 overflow-x-auto no-scrollbar"
      >
        {MAIN_LINKS.map((l, i) => (
          <Link
            key={l.href}
            href={l.href}
            className={`px-3.5 py-2 rounded-full text-[13px] whitespace-nowrap no-underline text-skin-ink bg-white/80 backdrop-blur ${
              i === 0 ? "font-semibold" : "font-medium"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>

      {/* Desktop */}
      <div className="hidden md:flex items-center justify-between px-14 pt-6">
        <Link href="/" className="flex items-center gap-3.5 text-skin-ink no-underline">
          <LogoMark size={52} />
          <span className="font-serif font-semibold text-[24px] leading-none -tracking-[0.3px]">
            Energiskap Tjörn
          </span>
        </Link>

        <nav
          aria-label="Huvudmeny"
          className="flex items-center gap-1 bg-white/72 backdrop-blur-sm p-1.5 rounded-full"
        >
          {MAIN_LINKS.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-[18px] py-2.5 rounded-full text-sm no-underline ${
                i === 0
                  ? "bg-skin-ink text-skin-cream font-semibold"
                  : "text-skin-ink font-medium hover:bg-white/60"
              }`}
            >
              {l.label}
            </Link>
          ))}
          {showDesktopTools && (
            <span className="px-[18px] py-2.5 rounded-full text-sm text-skin-ink font-medium flex items-center gap-1.5">
              Verktyg
              <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 9l6 6 6-6"
                  stroke="#142028"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {signedIn && <ComposeButton />}
          {isAdmin && (
            <Link
              href="/admin"
              className="px-4 py-2.5 border-[1.5px] border-skin-ink text-skin-ink rounded-full text-[13.5px] font-semibold no-underline"
            >
              Admin
            </Link>
          )}
          {!signedIn && (
            <>
              <Link
                href="/bli-medlem"
                className="px-[18px] py-2.5 border-[1.5px] border-skin-ink text-skin-ink rounded-full text-[13.5px] font-semibold no-underline"
              >
                Bli medlem
              </Link>
              <Link
                href="/login"
                className="px-5 py-2.5 bg-skin-ink text-skin-cream rounded-full text-[13.5px] font-semibold no-underline"
              >
                Logga in
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
