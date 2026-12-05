// Content model for a page's editable `blocks` jsonb column and for the
// body_blocks on projects / groups / activities.

export type HeadingLevel = 1 | 2 | 3;

export interface TextStyle {
  color?: string;
  align?: "left" | "center" | "right";
}

export interface HeadingBlock extends TextStyle {
  id: string;
  type: "heading";
  level: HeadingLevel;
  text: string;
}

export interface ParagraphBlock extends TextStyle {
  id: string;
  type: "paragraph";
  text: string;
}

export interface ImageBlock {
  id: string;
  type: "image";
  path: string;
  alt: string;
  caption?: string;
}

export interface GalleryBlock {
  id: string;
  type: "gallery";
  images: { path: string; alt?: string; caption?: string }[];
}

export interface FactBoxBlock {
  id: string;
  type: "factbox";
  title: string;
  facts: { id: string; label: string; value: string }[];
}

export interface ButtonBlock {
  id: string;
  type: "button";
  text: string;
  href: string;
  variant: "primary" | "secondary";
}

export interface ColumnsBlock {
  id: string;
  type: "columns";
  layout: "2-col" | "3-col";
  columns: Block[][];
}

export interface DocumentFile {
  id: string;
  name: string;
  path: string;
  size?: number;
  mime?: string;
}

export interface DocumentsBlock {
  id: string;
  type: "documents";
  title: string;
  documents: DocumentFile[];
}

export interface InstagramBlock {
  id: string;
  type: "instagram";
  username: string;
  posts: { url: string }[];
  showProfileCard: boolean;
}

export type Block =
  | HeadingBlock
  | ParagraphBlock
  | ImageBlock
  | GalleryBlock
  | FactBoxBlock
  | ButtonBlock
  | ColumnsBlock
  | DocumentsBlock
  | InstagramBlock;

export type BlockKind = Block["type"];

export function isBlock(x: unknown): x is Block {
  if (!x || typeof x !== "object") return false;
  const b = x as { id?: unknown; type?: unknown };
  return (
    typeof b.id === "string" &&
    (b.type === "heading" ||
      b.type === "paragraph" ||
      b.type === "image" ||
      b.type === "gallery" ||
      b.type === "factbox" ||
      b.type === "button" ||
      b.type === "columns" ||
      b.type === "documents" ||
      b.type === "instagram")
  );
}

export function parseBlocks(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  const out: Block[] = [];
  for (const item of raw) {
    if (!isBlock(item)) continue;
    if (item.type === "columns") {
      const cols = Array.isArray((item as ColumnsBlock).columns)
        ? (item as ColumnsBlock).columns.map((col) => parseBlocks(col))
        : [[], []];
      out.push({ ...item, columns: cols });
    } else {
      out.push(item);
    }
  }
  return out;
}

export function findBlock<T extends Block>(blocks: Block[], id: string): T | null {
  return (blocks.find((b) => b.id === id) as T | undefined) ?? null;
}

export function newId(prefix = "b"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyBlock(kind: BlockKind): Block {
  const id = newId();
  switch (kind) {
    case "heading":
      return { id, type: "heading", level: 2, text: "Ny rubrik" };
    case "paragraph":
      return { id, type: "paragraph", text: "Ny text." };
    case "image":
      return { id, type: "image", path: "", alt: "" };
    case "gallery":
      return { id, type: "gallery", images: [] };
    case "factbox":
      return {
        id,
        type: "factbox",
        title: "Fakta",
        facts: [{ id: newId("f"), label: "", value: "" }],
      };
    case "button":
      return { id, type: "button", text: "Knapp", href: "#", variant: "primary" };
    case "columns":
      return { id, type: "columns", layout: "2-col", columns: [[], []] };
    case "documents":
      return { id, type: "documents", title: "Dokument", documents: [] };
    case "instagram":
      return { id, type: "instagram", username: "", posts: [], showProfileCard: true };
  }
}

// ─── Hero settings ───────────────────────────────────────────────────────────

export type HeroPosition =
  | "top-left" | "top-center" | "top-right"
  | "center-left" | "center" | "center-right"
  | "bottom-left" | "bottom-center" | "bottom-right";

export interface HeroBox {
  position: HeroPosition;
  offset_x: number;
  offset_y: number;
  max_width: number;
  background_color: string;
  background_opacity: number;
  border_radius: number;
  border_width: number;
  text_color: string;
}

export interface HeroOverlay {
  color: string;
  opacity: number;
  gradient: "none" | "top-dark" | "bottom-dark" | "radial-center";
}

export const DEFAULT_HERO_BOX: HeroBox = {
  position: "bottom-left",
  offset_x: 20,
  offset_y: 60,
  max_width: 560,
  background_color: "#F5EEE0",
  background_opacity: 1,
  border_radius: 22,
  border_width: 2,
  text_color: "#142028",
};

export const DEFAULT_HERO_OVERLAY: HeroOverlay = {
  color: "#000000",
  opacity: 0,
  gradient: "none",
};

export function parseHeroBox(raw: unknown): HeroBox {
  if (!raw || typeof raw !== "object") return DEFAULT_HERO_BOX;
  return { ...DEFAULT_HERO_BOX, ...(raw as Partial<HeroBox>) };
}

export function parseHeroOverlay(raw: unknown): HeroOverlay {
  if (!raw || typeof raw !== "object") return DEFAULT_HERO_OVERLAY;
  return { ...DEFAULT_HERO_OVERLAY, ...(raw as Partial<HeroOverlay>) };
}

// ─── Home sections ───────────────────────────────────────────────────────────

export type HomeSectionType = "feed" | "projects" | "activities" | "groups";

export interface HomeSection {
  id: string;
  type: HomeSectionType;
  title: string;
  visible: boolean;
  limit?: number;
}

export function parseHomeSections(raw: unknown): HomeSection[] {
  if (!Array.isArray(raw)) return defaultHomeSections();
  const result: HomeSection[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const s = item as Partial<HomeSection>;
    if (!s.id || !s.type) continue;
    if (s.type !== "feed" && s.type !== "projects" && s.type !== "activities" && s.type !== "groups") continue;
    result.push({
      id: s.id,
      type: s.type,
      title: s.title ?? "",
      visible: s.visible !== false,
      limit: s.limit,
    });
  }
  return result;
}

export function defaultHomeSections(): HomeSection[] {
  return [
    { id: "feed", type: "feed", title: "Senaste inlägg från Tjörn", visible: true },
    { id: "projects", type: "projects", title: "Pågående projekt", visible: true, limit: 6 },
    { id: "activities", type: "activities", title: "Kommande aktiviteter", visible: true, limit: 4 },
    { id: "groups", type: "groups", title: "Grupper och energigemenskaper", visible: true, limit: 3 },
  ];
}

// ─── Visibility / width ─────────────────────────────────────────────────────

export type Visibility = "visible" | "hidden" | "archived";

export function parseVisibility(raw: unknown): Visibility {
  if (raw === "hidden" || raw === "archived") return raw;
  return "visible";
}

export type ContentWidth = "narrow" | "wide" | "full";

export function parseContentWidth(raw: unknown): ContentWidth {
  if (raw === "wide" || raw === "full") return raw;
  return "narrow";
}

export const WIDTH_CONTAINER_CLASS: Record<ContentWidth, string> = {
  narrow: "max-w-3xl mx-auto px-5 md:px-10",
  wide: "max-w-6xl mx-auto px-5 md:px-14",
  full: "w-full px-5 md:px-14",
};

// ─── Activity extra images ───────────────────────────────────────────────────

export interface ActivityImage {
  path: string;
  alt?: string;
  caption?: string;
}

export function parseActivityImages(raw: unknown): ActivityImage[] {
  if (!Array.isArray(raw)) return [];
  const out: ActivityImage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const i = item as { path?: unknown };
    if (typeof i.path === "string" && i.path) {
      out.push({
        path: i.path,
        alt: typeof (item as { alt?: unknown }).alt === "string" ? (item as { alt: string }).alt : undefined,
        caption: typeof (item as { caption?: unknown }).caption === "string" ? (item as { caption: string }).caption : undefined,
      });
    }
  }
  return out;
}

// ─── Fonts & button style ───────────────────────────────────────────────────

export type FontHeading = "fraunces" | "playfair" | "dm-serif" | "space-grotesk";
export type FontBody = "inter" | "manrope" | "lora" | "source-sans";

export const HEADING_FONT_LABEL: Record<FontHeading, string> = {
  fraunces: "Fraunces — varm serif (default)",
  playfair: "Playfair Display — klassisk serif",
  "dm-serif": "DM Serif Display — editorial serif",
  "space-grotesk": "Space Grotesk — modern grotesk",
};

export const BODY_FONT_LABEL: Record<FontBody, string> = {
  inter: "Inter — humanist sans (default)",
  manrope: "Manrope — rundad sans",
  lora: "Lora — serif för brödtext",
  "source-sans": "Source Sans 3 — ren sans",
};

export function parseFontHeading(raw: unknown): FontHeading {
  if (raw === "playfair" || raw === "dm-serif" || raw === "space-grotesk") return raw;
  return "fraunces";
}
export function parseFontBody(raw: unknown): FontBody {
  if (raw === "manrope" || raw === "lora" || raw === "source-sans") return raw;
  return "inter";
}

export type ButtonShape = "pill" | "rounded" | "square";

export interface ButtonStyle {
  shape: ButtonShape;
  background_color: string;
  text_color: string;
  border_width: number;
  border_color: string;
}

export const DEFAULT_BUTTON_STYLE: ButtonStyle = {
  shape: "pill",
  background_color: "#142028",
  text_color: "#F5EEE0",
  border_width: 0,
  border_color: "#142028",
};

export function parseButtonStyle(raw: unknown): ButtonStyle {
  if (!raw || typeof raw !== "object") return DEFAULT_BUTTON_STYLE;
  const s = raw as Partial<ButtonStyle>;
  return {
    shape: s.shape === "rounded" || s.shape === "square" ? s.shape : "pill",
    background_color: typeof s.background_color === "string" ? s.background_color : DEFAULT_BUTTON_STYLE.background_color,
    text_color: typeof s.text_color === "string" ? s.text_color : DEFAULT_BUTTON_STYLE.text_color,
    border_width: typeof s.border_width === "number" ? s.border_width : 0,
    border_color: typeof s.border_color === "string" ? s.border_color : DEFAULT_BUTTON_STYLE.border_color,
  };
}

export const BUTTON_RADIUS_PX: Record<ButtonShape, number> = {
  pill: 999,
  rounded: 12,
  square: 4,
};

// ─── Site settings ───────────────────────────────────────────────────────────

export interface SiteSettings {
  siteName: string;
  navTitle: string;
  logoImagePath: string | null;
  backgroundColor: string | null;
  footerBackgroundColor: string | null;
  footerBlocks: Block[];
  fontHeading: FontHeading;
  fontBody: FontBody;
  buttonStyle: ButtonStyle;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: "Energiskap Tjörn",
  navTitle: "Energiskap Tjörn",
  logoImagePath: null,
  backgroundColor: null,
  footerBackgroundColor: null,
  footerBlocks: [],
  fontHeading: "fraunces",
  fontBody: "inter",
  buttonStyle: DEFAULT_BUTTON_STYLE,
};
