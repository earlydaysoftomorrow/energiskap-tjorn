import type { HeroOverlay as HeroOverlayT } from "@/lib/cms/blocks";

function hexWithOpacity(hex: string, opacity: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export function HeroOverlay({ overlay }: { overlay: HeroOverlayT }) {
  if (overlay.opacity <= 0 && overlay.gradient === "none") return null;

  const base = hexWithOpacity(overlay.color, overlay.opacity);
  let background: string;

  switch (overlay.gradient) {
    case "top-dark":
      background = `linear-gradient(180deg, ${base} 0%, transparent 70%)`;
      break;
    case "bottom-dark":
      background = `linear-gradient(0deg, ${base} 0%, transparent 70%)`;
      break;
    case "radial-center":
      background = `radial-gradient(ellipse at center, transparent 20%, ${base} 100%)`;
      break;
    default:
      background = base;
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{ background }}
    />
  );
}
