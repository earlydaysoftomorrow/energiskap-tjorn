// Content model for a page's editable `blocks` jsonb column.

export type HeadingLevel = 1 | 2 | 3;

export interface HeadingBlock {
  id: string;
  type: "heading";
  level: HeadingLevel;
  text: string;
}

export interface ParagraphBlock {
  id: string;
  type: "paragraph";
  text: string;
}

export interface ImageBlock {
  id: string;
  type: "image";
  path: string; // Supabase storage path
  alt: string;
}

export interface ButtonBlock {
  id: string;
  type: "button";
  text: string;
  href: string;
  variant: "primary" | "secondary";
}

export type Block = HeadingBlock | ParagraphBlock | ImageBlock | ButtonBlock;

export function isBlock(x: unknown): x is Block {
  if (!x || typeof x !== "object") return false;
  const b = x as { id?: unknown; type?: unknown };
  return (
    typeof b.id === "string" &&
    (b.type === "heading" ||
      b.type === "paragraph" ||
      b.type === "image" ||
      b.type === "button")
  );
}

export function parseBlocks(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isBlock);
}

export function findBlock<T extends Block>(blocks: Block[], id: string): T | null {
  return (blocks.find((b) => b.id === id) as T | undefined) ?? null;
}
