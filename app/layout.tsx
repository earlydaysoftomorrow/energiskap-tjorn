import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
});
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Energiskap Tjörn",
  description:
    "Energi vi gör tillsammans på Tjörn — en förening för demokratisk, lokal och ekologiskt hållbar energi.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#142028",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sv" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">
        <div
          id="initial-splash"
          aria-hidden="true"
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#f5eee0",
            zIndex: 1000,
            pointerEvents: "none",
            opacity: 0,
            transition: "opacity 200ms",
          }}
        />
        {children}
      </body>
    </html>
  );
}
