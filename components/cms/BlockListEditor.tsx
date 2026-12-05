"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { createClient } from "@/lib/supabase/client";
import {
  emptyBlock,
  type Block,
  type BlockKind,
  type ColumnsBlock,
} from "@/lib/cms/blocks";
import { BlockRenderer } from "./BlockRenderer";
import { BlockForm, KIND_LABEL } from "./BlockForms";

type Table = "pages" | "projects" | "groups" | "activities" | "site_settings";
type Column = "blocks" | "body_blocks" | "footer_blocks";

interface Props {
  rowId: string;
  table: Table;
  column: Column;
  initial: Block[];
  canEdit: boolean;
  uploadPrefix: string;
}

const KINDS: BlockKind[] = [
  "heading",
  "paragraph",
  "image",
  "gallery",
  "factbox",
  "button",
  "documents",
  "instagram",
  "columns",
];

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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  async function persist(next: Block[]) {
    setBlocks(next);
    const supabase = createClient();
    const payload = { [column]: next };
    await supabase.from(table).update(payload).eq("id", rowId);
    router.refresh();
  }

  function patchBlock(id: string, patch: Partial<Block>) {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)),
    );
  }

  function removeTop(id: string) {
    void persist(blocks.filter((b) => b.id !== id));
  }

  function addTop(kind: BlockKind) {
    const nb = emptyBlock(kind);
    void persist([...blocks, nb]);
    setEditingId(nb.id);
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = blocks.findIndex((b) => b.id === active.id);
    const newIdx = blocks.findIndex((b) => b.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    void persist(arrayMove(blocks, oldIdx, newIdx));
  }

  // Inner column edits (for columns blocks)
  function updateColumnBlocks(parentId: string, colIndex: number, next: Block[]) {
    const nextTop = blocks.map((b) => {
      if (b.id !== parentId || b.type !== "columns") return b;
      const cols = b.columns.map((c, i) => (i === colIndex ? next : c));
      return { ...b, columns: cols } as ColumnsBlock;
    });
    void persist(nextTop);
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
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
        <article className="mt-10">
          {blocks.map((b) => (
            <SortableBlock key={b.id} id={b.id}>
              {editingId === b.id ? (
                <BlockForm
                  block={b}
                  uploadPrefix={uploadPrefix}
                  onChange={(patch) => patchBlock(b.id, patch)}
                  onSave={() => {
                    void persist(blocks);
                    setEditingId(null);
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : b.type === "columns" ? (
                <ColumnsEditor
                  block={b}
                  uploadPrefix={uploadPrefix}
                  onEditWrapper={() => setEditingId(b.id)}
                  onDeleteWrapper={() => removeTop(b.id)}
                  onColumnBlocksChange={(colIdx, next) => updateColumnBlocks(b.id, colIdx, next)}
                />
              ) : (
                <>
                  <BlockRenderer block={b} />
                  <AdminBlockBar
                    onEdit={() => setEditingId(b.id)}
                    onDelete={() => removeTop(b.id)}
                    label={KIND_LABEL[b.type]}
                  />
                </>
              )}
            </SortableBlock>
          ))}

          <AddBlockRow onAdd={addTop} />
        </article>
      </SortableContext>
    </DndContext>
  );
}

function SortableBlock({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.6 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style} className="relative group">
      <button
        type="button"
        aria-label="Dra för att flytta"
        {...attributes}
        {...listeners}
        className="absolute left-[-28px] top-3 w-7 h-7 rounded-full bg-skin-ink/0 group-hover:bg-skin-ink text-skin-cream flex items-center justify-center cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="6" r="1.5" fill="currentColor" />
          <circle cx="15" cy="6" r="1.5" fill="currentColor" />
          <circle cx="9" cy="12" r="1.5" fill="currentColor" />
          <circle cx="15" cy="12" r="1.5" fill="currentColor" />
          <circle cx="9" cy="18" r="1.5" fill="currentColor" />
          <circle cx="15" cy="18" r="1.5" fill="currentColor" />
        </svg>
      </button>
      {children}
    </div>
  );
}

function AdminBlockBar(props: {
  onEdit: () => void;
  onDelete: () => void;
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
      <IconBtn onClick={props.onEdit} label="Redigera">
        <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 20l4-1 10-10-3-3L5 16l-1 4z"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinejoin="round"
          />
        </svg>
      </IconBtn>
      <IconBtn onClick={props.onDelete} label="Ta bort">
        ×
      </IconBtn>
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

function AddBlockRow({ onAdd }: { onAdd: (k: BlockKind) => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <div className="mt-8">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-dashed border-skin-ink rounded-full text-sm font-semibold text-skin-ink"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          Lägg till block
        </button>
      </div>
    );
  }
  return (
    <div className="mt-8 flex flex-wrap gap-2 p-3 bg-skin-cream border border-skin-border rounded-[14px]">
      {KINDS.map((k) => (
        <button
          key={k}
          onClick={() => {
            onAdd(k);
            setOpen(false);
          }}
          className="px-3 py-1.5 bg-white border border-skin-border rounded-full text-[12.5px] font-semibold text-skin-ink hover:bg-skin-cream"
        >
          + {KIND_LABEL[k]}
        </button>
      ))}
      <button
        onClick={() => setOpen(false)}
        className="ml-auto text-[12.5px] text-skin-muted underline underline-offset-2"
      >
        Avbryt
      </button>
    </div>
  );
}

// ─── Columns block — inline editing of each column ──────────────────────────

function ColumnsEditor({
  block,
  uploadPrefix,
  onEditWrapper,
  onDeleteWrapper,
  onColumnBlocksChange,
}: {
  block: ColumnsBlock;
  uploadPrefix: string;
  onEditWrapper: () => void;
  onDeleteWrapper: () => void;
  onColumnBlocksChange: (colIndex: number, next: Block[]) => void;
}) {
  const cols = block.layout === "3-col" ? 3 : 2;
  const gridCls =
    cols === 3
      ? "mt-8 grid gap-6 md:grid-cols-3"
      : "mt-8 grid gap-6 md:grid-cols-2";

  return (
    <div className="relative border-[1.5px] border-dashed border-skin-border rounded-[16px] px-3 pb-3 pt-6 mt-6">
      <div className="absolute top-2 left-3 text-[10px] font-semibold text-skin-muted uppercase tracking-[0.06em]">
        Kolumner · {cols} st
      </div>
      <div className="absolute top-1 right-2 flex items-center gap-1 bg-skin-ink text-skin-cream rounded-full px-2 py-1 shadow">
        <button
          type="button"
          onClick={onEditWrapper}
          aria-label="Ändra layout"
          className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/15"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onDeleteWrapper}
          aria-label="Ta bort kolumner"
          className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/15 text-sm"
        >
          ×
        </button>
      </div>
      <div className={gridCls}>
        {block.columns.map((col, i) => (
          <ColumnDroppable
            key={i}
            blocks={col}
            uploadPrefix={`${uploadPrefix}/kol-${i}`}
            onChange={(next) => onColumnBlocksChange(i, next)}
          />
        ))}
      </div>
    </div>
  );
}

function ColumnDroppable({
  blocks,
  uploadPrefix,
  onChange,
}: {
  blocks: Block[];
  uploadPrefix: string;
  onChange: (next: Block[]) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  function patch(id: string, p: Partial<Block>) {
    onChange(blocks.map((b) => (b.id === id ? ({ ...b, ...p } as Block) : b)));
  }
  function remove(id: string) {
    onChange(blocks.filter((b) => b.id !== id));
  }
  function move(id: string, delta: -1 | 1) {
    const i = blocks.findIndex((b) => b.id === id);
    if (i < 0) return;
    const j = i + delta;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }
  function add(kind: BlockKind) {
    if (kind === "columns") return; // disallow nested
    const nb = emptyBlock(kind);
    onChange([...blocks, nb]);
    setEditingId(nb.id);
  }

  return (
    <div className="flex flex-col min-h-[80px] bg-skin-bg/40 rounded-[12px] p-2">
      {blocks.map((b, i) => (
        <div key={b.id} className="relative group">
          {editingId === b.id ? (
            <BlockForm
              block={b}
              uploadPrefix={uploadPrefix}
              onChange={(p) => patch(b.id, p)}
              onSave={() => setEditingId(null)}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <>
              <BlockRenderer block={b} />
              <div className="absolute -top-1 right-0 flex items-center gap-0.5 bg-skin-ink text-skin-cream rounded-full px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition shadow">
                <IconBtn disabled={i === 0} onClick={() => move(b.id, -1)} label="Upp">
                  ↑
                </IconBtn>
                <IconBtn disabled={i === blocks.length - 1} onClick={() => move(b.id, 1)} label="Ner">
                  ↓
                </IconBtn>
                <IconBtn onClick={() => setEditingId(b.id)} label="Redigera">
                  <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M4 20l4-1 10-10-3-3L5 16l-1 4z"
                      stroke="currentColor"
                      strokeWidth="2"
                      fill="none"
                      strokeLinejoin="round"
                    />
                  </svg>
                </IconBtn>
                <IconBtn onClick={() => remove(b.id)} label="Ta bort">
                  ×
                </IconBtn>
              </div>
            </>
          )}
        </div>
      ))}
      <ColumnAddButton onAdd={add} />
    </div>
  );
}

function ColumnAddButton({ onAdd }: { onAdd: (k: BlockKind) => void }) {
  const [open, setOpen] = useState(false);
  const KINDS_FOR_COL: BlockKind[] = [
    "heading",
    "paragraph",
    "image",
    "gallery",
    "factbox",
    "button",
    "documents",
    "instagram",
  ];
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 self-start inline-flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-dashed border-skin-ink/70 rounded-full text-[11.5px] font-semibold text-skin-ink"
      >
        + Block i kolumn
      </button>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap gap-1.5 p-2 bg-skin-cream border border-skin-border rounded-[12px]">
      {KINDS_FOR_COL.map((k) => (
        <button
          key={k}
          onClick={() => {
            onAdd(k);
            setOpen(false);
          }}
          className="px-2.5 py-1 bg-white border border-skin-border rounded-full text-[11px] font-semibold text-skin-ink"
        >
          + {KIND_LABEL[k]}
        </button>
      ))}
      <button
        onClick={() => setOpen(false)}
        className="ml-auto text-[11px] text-skin-muted underline"
      >
        Avbryt
      </button>
    </div>
  );
}
