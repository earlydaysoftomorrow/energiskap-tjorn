import type { CSSProperties, ReactNode } from "react";
import type { HeroBox as HeroBoxT } from "@/lib/cms/blocks";

function hexWithOpacity(hex: string, opacity: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

function placement(pos: HeroBoxT["position"]): CSSProperties {
  switch (pos) {
    case "top-left": return { top: 0, left: 0 };
    case "top-center": return { top: 0, left: "50%", transform: "translateX(-50%)" };
    case "top-right": return { top: 0, right: 0 };
    case "center-left": return { top: "50%", left: 0, transform: "translateY(-50%)" };
    case "center": return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
    case "center-right": return { top: "50%", right: 0, transform: "translateY(-50%)" };
    case "bottom-left": return { bottom: 0, left: 0 };
    case "bottom-center": return { bottom: 0, left: "50%", transform: "translateX(-50%)" };
    case "bottom-right": return { bottom: 0, right: 0 };
  }
}

export function HeroBox({
  box,
  children,
}: {
  box: HeroBoxT;
  children: ReactNode;
}) {
  const place = placement(box.position);

  // Ingen-bakgrund-läget: opacity exakt 0 betyder "ren text ovanpå bilden",
  // utan bakgrundsfärg, utan skugga, utan suddig glas-effekt.
  const noBackground = box.background_opacity === 0;

  const style: CSSProperties = {
    position: "absolute",
    ...place,
    marginLeft: box.position.endsWith("-left") ? box.offset_x : undefined,
    marginRight: box.position.endsWith("-right") ? box.offset_x : undefined,
    marginTop: box.position.startsWith("top") ? box.offset_y : undefined,
    marginBottom: box.position.startsWith("bottom") ? box.offset_y : undefined,
    maxWidth: box.max_width,
    width: `calc(100% - ${Math.max(box.offset_x * 2, 40)}px)`,
    color: box.text_color,
    padding: noBackground ? "20px 24px" : "20px 24px",
    zIndex: 10,
  };

  if (!noBackground) {
    style.background = hexWithOpacity(box.background_color, box.background_opacity);
    style.border = box.border_width > 0 ? `${box.border_width}px solid ${box.text_color}` : undefined;
    style.borderRadius = box.border_radius;
    style.boxShadow = "0 12px 40px rgba(20,32,40,0.18)";
    // Suddig glass-effekt endast vid transparent bakgrund med opacity > 0.
    style.backdropFilter = box.background_opacity < 1 ? "blur(6px)" : undefined;
    // Textskugga läggs på för att hålla kontrast när rutan är semi-transparent.
  } else {
    // Utan bakgrund — lägg på en mjuk text-skugga så texten står kvar
    // över ljusa partier av bilden.
    style.textShadow = "0 2px 6px rgba(0,0,0,0.35)";
  }

  return <div style={style}>{children}</div>;
}
