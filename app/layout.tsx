import type { Metadata, Viewport } from "next";
import {
  Fraunces, Playfair_Display, DM_Serif_Display, Space_Grotesk,
  Inter, Manrope, Lora, Source_Sans_3,
} from "next/font/google";
import "./globals.css";
import { fetchSiteSettings } from "@/lib/cms/fetchSiteSettings";
import { BUTTON_RADIUS_PX, type FontHeading, type FontBody } from "@/lib/cms/blocks";

const fraunces = Fraunces({ subsets: ["latin"], display: "swap", variable: "--font-fraunces" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap", variable: "--font-playfair" });
const dmSerif = DM_Serif_Display({ subsets: ["latin"], display: "swap", variable: "--font-dm-serif", weight: "400" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-space-grotesk" });

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });
const lora = Lora({ subsets: ["latin"], display: "swap", variable: "--font-lora" });
const sourceSans = Source_Sans_3({ subsets: ["latin"], display: "swap", variable: "--font-source-sans" });

const HEADING_VAR: Record<FontHeading, string> = {
  fraunces: "var(--font-fraunces)",
  playfair: "var(--font-playfair)",
  "dm-serif": "var(--font-dm-serif)",
  "space-grotesk": "var(--font-space-grotesk)",
};
const BODY_VAR: Record<FontBody, string> = {
  inter: "var(--font-inter)",
  manrope: "var(--font-manrope)",
  lora: "var(--font-lora)",
  "source-sans": "var(--font-source-sans)",
};

export const metadata: Metadata = {
  title: "Energiskap Tjörn",
  description:
    "Energi vi gör tillsammans på Tjörn — en förening för demokratisk, lokal och ekologiskt hållbar energi.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, themeColor: "#142028",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await fetchSiteSettings();
  const btn = settings.buttonStyle;

  const bodyStyle = {
    "--font-heading": HEADING_VAR[settings.fontHeading],
    "--font-body": BODY_VAR[settings.fontBody],
    "--skin-btn-bg": btn.background_color,
    "--skin-btn-text": btn.text_color,
    "--skin-btn-radius": `${BUTTON_RADIUS_PX[btn.shape]}px`,
    "--skin-btn-border-width": `${btn.border_width}px`,
    "--skin-btn-border-color": btn.border_color,
    "--site-body-text-color": settings.bodyTextColor ?? "inherit",
    "--site-footer-text-color": settings.footerTextColor ?? "inherit",
    "--site-body-size": `${settings.bodyTextSize}px`,
    "--site-heading-scale": `${settings.headingSizeScale}`,
    background: settings.backgroundColor ?? undefined,
    fontSize: `${settings.bodyTextSize}px`,
    color: settings.bodyTextColor ?? undefined,
  } as React.CSSProperties;

  const htmlClasses = [
    fraunces.variable, playfair.variable, dmSerif.variable, spaceGrotesk.variable,
    inter.variable, manrope.variable, lora.variable, sourceSans.variable,
  ].join(" ");

  return (
    <html lang="sv" className={htmlClasses}>
      <body className="font-sans antialiased" style={bodyStyle}>
        <div
          id="initial-splash" aria-hidden="true"
          style={{
            position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
            background: settings.backgroundColor ?? "#f5eee0",
            zIndex: 1000, pointerEvents: "none", opacity: 0, transition: "opacity 200ms",
          }}
        />
        {children}
      </body>
    </html>
  );
}
