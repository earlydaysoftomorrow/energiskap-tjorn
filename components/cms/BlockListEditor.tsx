"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  emptyBlock,
  type Block,
  type BlockKind,
  type HeadingBlock,
  type ParagraphBlock,
  type ImageBlock,
  type GalleryBlock,
  type FactBoxBlock,
  newId,
} from "@/lib/cms/blocks";
import { BlockRenderer } from "./BlockRenderer";
import { ColorPicker } from "./ColorPicker";
import { ImageUpload } from "@/components/media/ImageUpload";
import { transformedUrl } from "@/lib/media/storage";

type Table = "pages" | "projects" | "groups" | "activities";
type Column = "blocks" | "body_blocks";

interface Props {
  rowId: string;
  table: Table;
  column: Column;
  initial: Block[];
  canEdit: boolean;
  uploadPrefix: string;
}

const KIND_LABEL: Record<BlockKind, string> = {
  heading: "Rubrik",
  paragraph: "Text",
  image: "Bild",
  gallery: "Bildgalleri",
  factbox: "Faktaruta",
  button: "Knapp",
};

export function BlockListEditor({
  rowId,
  table,
  column,
  initial,
  canEdit,
  uploadPrefix,
}: Props) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<Block[]>(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  async function persist(next: Block[]) {
    setBlocks(next);
    const supabase = createClient();
    const payload = { [column]: next };
    await supabase.from(table).update(payload).eq("id", rowId);
    router.refresh();
  }

  function update(id: string, patch: Partial<Block>) {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)),
    );
  }

  function remove(id: string) {
    const next = blocks.filter((b) => b.id !== id);
    void persist(next);
  }

  function move(id: string, delta: -1 | 1) {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const target = idx + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [b] = next.splice(idx, 1);
    next.splice(target, 0, b);
    void persist(next);
  }

  function add(kind: BlockKind) {
    const next = [...blocks, emptyBlock(kind)];
    void persist(next);
    setAddOpen(false);
    setEditingId(next[next.length - 1].id);
  }

  if (!canEdit) {
    return (
      <article className="mt-10">
        {blocks.map((b) => (
          <BlockRenderer key={b.id} block={b} />
        ))}
      </article>
    );
  }

  return (
    <article className="mt-10">
      {blocks.map((b, i) => (
        <div key={b.id} className="relative group">
          {editingId === b.id ? (
            <EditorForBlock
              block={b}
              uploadPrefix={uploadPrefix}
              onChange={(patch) => update(b.id, patch)}
              onSave={() => {
                void persist(blocks);
                setEditingId(null);
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <>
              <BlockRenderer block={b} />
              <AdminBlockBar
                canMoveUp={i > 0}
                canMoveDown={i < blocks.length - 1}
                onEdit={() => setEditingId(b.id)}
                onDelete={() => remove(b.id)}
                onUp={() => move(b.id, -1)}
                onDown={() => move(b.id, 1)}
                label={KIND_LABEL[b.type]}
              />
            </>
          )}
        </div>
      ))}

      <div className="mt-8">
        {addOpen ? (
          <div className="flex flex-wrap gap-2 p-3 bg-skin-cream border border-skin-border rounded-[14px]">
            {(["heading", "paragraph", "image", "gallery", "factbox", "button"] as BlockKind[]).map(
              (k) => (
                <button
                  key={k}
                  onClick={() => add(k)}
                  className="px-3 py-1.5 bg-white border border-skin-border rounded-full text-[12.5px] font-semibold text-skin-ink hover:bg-skin-cream"
                >
                  + {KIND_LABEL[k]}
                </button>
              ),
            )}
            <button
              onClick={() => setAddOpen(false)}
              className="ml-auto text-[12.5px] text-skin-muted underline underline-offset-2"
            >
              Avbryt
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-dashed border-skin-ink rounded-full text-sm font-semibold text-skin-ink"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            Lägg till block
          </button>
        )}
      </div>
    </article>
  );
}

function AdminBlockBar(props: {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onUp: () => void;
  onDown: () => void;
  label: string;
}) {
  return (
    <div
      className="absolute -top-1 right-0 flex items-center gap-1 bg-skin-ink text-skin-cream rounded-full px-2 py-1 opacity-0 group-hover:opacity-100 transition shadow"
      role="toolbar"
    >
      <span className="text-[10px] uppercase tracking-[0.06em] font-semibold pr-1 opacity-80">
        {props.label}
      </span>
      <IconBtn disabled={!props.canMoveUp} onClick={props.onUp} label="Flytta upp">↑</IconBtn>
      <IconBtn disabled={!props.canMoveDown} onClick={props.onDown} label="Flytta ner">↓</IconBtn>
      <IconBtn onClick={props.onEdit} label="Redigera">
        <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
        </svg>
      </IconBtn>
      <IconBtn onClick={props.onDelete} label="Ta bort">×</IconBtn>
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-30 text-sm"
    >
      {children}
    </button>
  );
}

// ─── Per-type forms ──────────────────────────────────────────────────────────

function EditorForBlock({
  block,
  uploadPrefix,
  onChange,
  onSave,
  onCancel,
}: {
  block: Block;
  uploadPrefix: string;
  onChange: (patch: Partial<Block>) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="my-6 bg-skin-cream border-2 border-skin-accent rounded-[16px] p-4 md:p-5">
      <div className="text-xs font-semibold text-skin-muted uppercase tracking-[0.06em] mb-3">
        Redigerar: {KIND_LABEL[block.type]}
      </div>

      {block.type === "heading" && (
        <HeadingForm block={block} onChange={onChange} />
      )}
      {block.type === "paragraph" && (
        <ParagraphForm block={block} onChange={onChange} />
      )}
      {block.type === "image" && (
        <ImageForm block={block} uploadPrefix={uploadPrefix} onChange={onChange} />
      )}
      {block.type === "gallery" && (
        <GalleryForm block={block} uploadPrefix={uploadPrefix} onChange={onChange} />
      )}
      {block.type === "factbox" && (
        <FactBoxForm block={block} onChange={onChange} />
      )}
      {block.type === "button" && <ButtonForm block={block} onChange={onChange} />}

      <div className="mt-4 flex items-center justify-end gap-2">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-skin-ink rounded-full font-semibold text-sm"
        >
          Avbryt
        </button>
        <button
          onClick={onSave}
          className="px-5 py-2 bg-skin-ink text-skin-cream rounded-full font-semibold text-sm"
        >
          Klar
        </button>
      </div>
    </div>
  );
}

function HeadingForm({
  block,
  onChange,
}: {
  block: HeadingBlock;
  onChange: (patch: Partial<HeadingBlock>) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <input
        type="text"
        value={block.text}
        onChange={(e) => onChange({ text: e.target.value })}
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white font-serif text-[22px]"
      />
      <div className="flex items-center gap-3 flex-wrap">
        <label className="text-[11px] font-semibold text-skin-ink flex items-center gap-2">
          Nivå
          <select
            value={block.level}
            onChange={(e) => onChange({ level: Number(e.target.value) as 1 | 2 | 3 })}
            className="px-2 py-1 rounded border border-skin-border bg-white text-sm"
          >
            <option value={1}>H1</option>
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </select>
        </label>
        <ColorPicker
          value={block.color}
          onChange={(c) => onChange({ color: c })}
          label="Textfärg"
        />
      </div>
    </div>
  );
}

function ParagraphForm({
  block,
  onChange,
}: {
  block: ParagraphBlock;
  onChange: (patch: Partial<ParagraphBlock>) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <textarea
        value={block.text}
        onChange={(e) => onChange({ text: e.target.value })}
        rows={6}
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-[17px] leading-[1.6] resize-y"
      />
      <ColorPicker
        value={block.color}
        onChange={(c) => onChange({ color: c })}
        label="Textfärg"
      />
    </div>
  );
}

function ImageForm({
  block,
  uploadPrefix,
  onChange,
}: {
  block: ImageBlock;
  uploadPrefix: string;
  onChange: (patch: Partial<ImageBlock>) => void;
}) {
  const preview = transformedUrl(block.path, { width: 600, resize: "contain" });
  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[16/9] rounded-skin bg-skin-border/60 overflow-hidden flex items-center justify-center">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={block.alt} className="w-full h-full object-contain" />
        ) : (
          <div className="text-skin-muted text-sm">Ingen bild uppladdad</div>
        )}
      </div>
      <ImageUpload
        pathPrefix={`${uploadPrefix}/bild`}
        label={block.path ? "Byt bild" : "Ladda upp bild"}
        onUploaded={(path) => onChange({ path })}
      />
      <input
        type="text"
        value={block.alt}
        onChange={(e) => onChange({ alt: e.target.value })}
        placeholder="Alt-text (vad bilden visar)"
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
      />
      <input
        type="text"
        value={block.caption ?? ""}
        onChange={(e) => onChange({ caption: e.target.value || undefined })}
        placeholder="Bildtext (valfritt)"
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
      />
    </div>
  );
}

function GalleryForm({
  block,
  uploadPrefix,
  onChange,
}: {
  block: GalleryBlock;
  uploadPrefix: string;
  onChange: (patch: Partial<GalleryBlock>) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {block.images.map((img, i) => {
          const preview = transformedUrl(img.path, { width: 400, resize: "cover" });
          return (
            <div key={`${img.path}-${i}`} className="relative border border-skin-border rounded-skin overflow-hidden bg-skin-border/60">
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt={img.alt ?? ""} className="w-full aspect-[16/10] object-cover" />
              )}
              <button
                type="button"
                onClick={() => {
                  const next = block.images.filter((_, idx) => idx !== i);
                  onChange({ images: next });
                }}
                aria-label="Ta bort"
                className="absolute top-1 right-1 w-7 h-7 rounded-full bg-skin-ink/80 text-skin-cream text-xs"
              >
                ×
              </button>
              <input
                type="text"
                value={img.caption ?? ""}
                onChange={(e) => {
                  const next = block.images.map((it, idx) =>
                    idx === i ? { ...it, caption: e.target.value || undefined } : it,
                  );
                  onChange({ images: next });
                }}
                placeholder="Bildtext"
                className="w-full px-2 py-1.5 border-t border-skin-border bg-white text-xs"
              />
            </div>
          );
        })}
      </div>
      <ImageUpload
        pathPrefix={`${uploadPrefix}/galleri`}
        label="Lägg till bild i galleri"
        onUploaded={(path) => onChange({ images: [...block.images, { path }] })}
      />
    </div>
  );
}

function FactBoxForm({
  block,
  onChange,
}: {
  block: FactBoxBlock;
  onChange: (patch: Partial<FactBoxBlock>) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <input
        type="text"
        value={block.title}
        onChange={(e) => onChange({ title: e.target.value })}
        placeholder="Faktarutans rubrik"
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white font-semibold text-sm"
      />
      <div className="flex flex-col gap-2">
        {block.facts.map((f, i) => (
          <div key={f.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
            <input
              type="text"
              value={f.label}
              onChange={(e) => {
                const next = block.facts.map((it, idx) =>
                  idx === i ? { ...it, label: e.target.value } : it,
                );
                onChange({ facts: next });
              }}
              placeholder="Rubrik"
              className="px-3 py-2 rounded-xl border border-skin-border bg-white text-sm"
            />
            <input
              type="text"
              value={f.value}
              onChange={(e) => {
                const next = block.facts.map((it, idx) =>
                  idx === i ? { ...it, value: e.target.value } : it,
                );
                onChange({ facts: next });
              }}
              placeholder="Fakta"
              className="px-3 py-2 rounded-xl border border-skin-border bg-white text-sm"
            />
            <button
              type="button"
              onClick={() => onChange({ facts: block.facts.filter((_, idx) => idx !== i) })}
              aria-label="Ta bort rad"
              className="w-8 h-8 rounded-full bg-skin-border/70 hover:bg-skin-border text-skin-ink text-sm"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          onChange({
            facts: [...block.facts, { id: newId("f"), label: "", value: "" }],
          })
        }
        className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-dashed border-skin-ink rounded-full text-[12.5px] font-semibold text-skin-ink"
      >
        + Lägg till rad
      </button>
    </div>
  );
}

function ButtonForm({
  block,
  onChange,
}: {
  block: Block & { type: "button" };
  onChange: (patch: Partial<Block>) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <input
        type="text"
        value={block.text}
        onChange={(e) => onChange({ text: e.target.value })}
        placeholder="Knapp­text"
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
      />
      <input
        type="text"
        value={block.href}
        onChange={(e) => onChange({ href: e.target.value })}
        placeholder="URL eller /sökväg"
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm font-mono"
      />
      <label className="text-[11px] font-semibold text-skin-ink flex items-center gap-2">
        Stil
        <select
          value={block.variant}
          onChange={(e) => onChange({ variant: e.target.value as "primary" | "secondary" })}
          className="px-2 py-1 rounded border border-skin-border bg-white text-sm"
        >
          <option value="primary">Framhävd</option>
          <option value="secondary">Mjuk</option>
        </select>
      </label>
    </div>
  );
}
