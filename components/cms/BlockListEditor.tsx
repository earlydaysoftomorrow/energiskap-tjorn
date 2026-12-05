"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext, closestCorners, PointerSensor, useSensor, useSensors, useDroppable,
  type DragEndEvent, type DragOverEvent, type DragStartEvent, DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { createClient } from "@/lib/supabase/client";
import {
  emptyBlock,
  BLOCK_WIDTH_CLASS, BLOCK_WIDTH_LABEL,
  type Block, type BlockKind, type BlockWidth, type ColumnsBlock,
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
  "heading", "paragraph", "image", "gallery", "factbox",
  "button", "documents", "instagram", "form", "divider", "columns",
];

const WIDTHS: BlockWidth[] = ["full", "3/4", "2/3", "1/2", "1/3", "1/4"];

// ─── Container path helpers ──────────────────────────────────────────────────

type ContainerPath = { kind: "root" } | { kind: "col"; parentId: string; colIdx: number };

const ROOT_ID = "__root__";

function containerId(p: ContainerPath): string {
  if (p.kind === "root") return ROOT_ID;
  return `col::${p.parentId}::${p.colIdx}`;
}
function parseContainerId(id: string): ContainerPath | null {
  if (id === ROOT_ID) return { kind: "root" };
  if (!id.startsWith("col::")) return null;
  const parts = id.split("::");
  if (parts.length !== 3) return null;
  return { kind: "col", parentId: parts[1], colIdx: Number(parts[2]) };
}
function buildContainerMap(blocks: Block[]): Map<string, ContainerPath> {
  const m = new Map<string, ContainerPath>();
  for (const b of blocks) {
    m.set(b.id, { kind: "root" });
    if (b.type === "columns") {
      b.columns.forEach((col, colIdx) => {
        for (const inner of col) {
          m.set(inner.id, { kind: "col", parentId: b.id, colIdx });
        }
      });
    }
  }
  return m;
}
function getContainer(blocks: Block[], p: ContainerPath): Block[] {
  if (p.kind === "root") return blocks;
  const parent = blocks.find((b) => b.id === p.parentId);
  if (!parent || parent.type !== "columns") return [];
  return parent.columns[p.colIdx] ?? [];
}
function setContainer(blocks: Block[], p: ContainerPath, next: Block[]): Block[] {
  if (p.kind === "root") return next;
  return blocks.map((b) => {
    if (b.id !== p.parentId || b.type !== "columns") return b;
    const cols = b.columns.map((col, idx) => (idx === p.colIdx ? next : col));
    return { ...b, columns: cols } as ColumnsBlock;
  });
}
function removeById(blocks: Block[], id: string): Block[] {
  const next: Block[] = [];
  for (const b of blocks) {
    if (b.id === id) continue;
    if (b.type === "columns") {
      next.push({ ...b, columns: b.columns.map((col) => col.filter((x) => x.id !== id)) } as ColumnsBlock);
    } else {
      next.push(b);
    }
  }
  return next;
}
function findById(blocks: Block[], id: string): Block | null {
  for (const b of blocks) {
    if (b.id === id) return b;
    if (b.type === "columns") {
      for (const col of b.columns) {
        const hit = col.find((x) => x.id === id);
        if (hit) return hit;
      }
    }
  }
  return null;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function BlockListEditor({
  rowId, table, column, initial, canEdit, uploadPrefix,
}: Props) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<Block[]>(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  async function persist(next: Block[]) {
    setBlocks(next);
    const supabase = createClient();
    const payload = { [column]: next };
    await supabase.from(table).update(payload).eq("id", rowId);
    router.refresh();
  }

  function patchBlock(id: string, patch: Partial<Block>) {
    setBlocks((prev) => {
      function patchIn(list: Block[]): Block[] {
        return list.map((b) => {
          if (b.id === id) return { ...b, ...patch } as Block;
          if (b.type === "columns") return { ...b, columns: b.columns.map(patchIn) } as ColumnsBlock;
          return b;
        });
      }
      return patchIn(prev);
    });
  }

  function setBlockWidth(id: string, width: BlockWidth) {
    const next = (function mapIn(list: Block[]): Block[] {
      return list.map((b) => {
        if (b.id === id) return { ...b, width } as Block;
        if (b.type === "columns") return { ...b, columns: b.columns.map(mapIn) } as ColumnsBlock;
        return b;
      });
    })(blocks);
    void persist(next);
  }

  function removeTop(id: string) { void persist(removeById(blocks, id)); }
  function addTop(kind: BlockKind) {
    const nb = emptyBlock(kind);
    void persist([...blocks, nb]);
    setEditingId(nb.id);
  }

  function handleDragStart(e: DragStartEvent) { setDraggingId(String(e.active.id)); }
  function handleDragEnd(e: DragEndEvent) {
    setDraggingId(null);
    const { active, over } = e;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const containerMap = buildContainerMap(blocks);
    const sourcePath = containerMap.get(activeId);
    if (!sourcePath) return;

    let targetPath: ContainerPath | null = parseContainerId(overId);
    let overBlockIdx: number | null = null;

    if (!targetPath) {
      targetPath = containerMap.get(overId) ?? null;
      if (!targetPath) return;
      const targetList = getContainer(blocks, targetPath);
      overBlockIdx = targetList.findIndex((b) => b.id === overId);
    }

    const activeBlock = findById(blocks, activeId);
    if (activeBlock?.type === "columns" && targetPath.kind === "col") return;

    if (
      sourcePath.kind === targetPath.kind &&
      (sourcePath.kind === "root" ||
        (sourcePath.kind === "col" && targetPath.kind === "col" &&
          sourcePath.parentId === targetPath.parentId && sourcePath.colIdx === targetPath.colIdx))
    ) {
      const list = getContainer(blocks, sourcePath);
      const oldIdx = list.findIndex((b) => b.id === activeId);
      let newIdx = overBlockIdx ?? list.length - 1;
      if (oldIdx < 0 || newIdx < 0 || oldIdx === newIdx) return;
      void persist(setContainer(blocks, sourcePath, arrayMove(list, oldIdx, newIdx)));
      return;
    }

    if (!activeBlock) return;
    const withoutSource = setContainer(
      blocks, sourcePath,
      getContainer(blocks, sourcePath).filter((b) => b.id !== activeId),
    );
    const targetList = getContainer(withoutSource, targetPath);
    const insertAt = overBlockIdx != null ? overBlockIdx : targetList.length;
    const nextList = [...targetList.slice(0, insertAt), activeBlock, ...targetList.slice(insertAt)];
    void persist(setContainer(withoutSource, targetPath, nextList));
  }

  function handleDragOver(_: DragOverEvent) {}

  if (!canEdit) {
    return (
      <article className="mt-10 grid grid-cols-12 gap-x-6 gap-y-6">
        {blocks.map((b) => (
          <div key={b.id} className={BLOCK_WIDTH_CLASS[b.width ?? "full"]}>
            <BlockRenderer block={b} />
          </div>
        ))}
      </article>
    );
  }

  const draggedBlock = draggingId ? findById(blocks, draggingId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDraggingId(null)}
    >
      <RootDroppable>
        <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <article className="mt-10 grid grid-cols-12 gap-x-6 gap-y-6">
            {blocks.map((b) => (
              <SortableBlock key={b.id} id={b.id} widthClass={BLOCK_WIDTH_CLASS[b.width ?? "full"]}>
                {editingId === b.id ? (
                  <BlockForm
                    block={b}
                    uploadPrefix={uploadPrefix}
                    onChange={(patch) => patchBlock(b.id, patch)}
                    onSave={() => { void persist(blocks); setEditingId(null); }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : b.type === "columns" ? (
                  <ColumnsContainer
                    block={b}
                    uploadPrefix={uploadPrefix}
                    editingId={editingId}
                    setEditingId={setEditingId}
                    onEditWrapper={() => setEditingId(b.id)}
                    onDeleteWrapper={() => removeTop(b.id)}
                    onPatchInner={(id, patch) => patchBlock(id, patch)}
                    onCommit={() => void persist(blocks)}
                    onAddToColumn={(parentId, colIdx, kind) => {
                      const nb = emptyBlock(kind);
                      const next = blocks.map((x) => {
                        if (x.id !== parentId || x.type !== "columns") return x;
                        const cols = x.columns.map((c, i) => (i === colIdx ? [...c, nb] : c));
                        return { ...x, columns: cols } as ColumnsBlock;
                      });
                      void persist(next);
                      setEditingId(nb.id);
                    }}
                    onRemoveInner={(id) => removeTop(id)}
                  />
                ) : (
                  <>
                    <BlockRenderer block={b} />
                    <AdminBlockBar
                      currentWidth={b.width ?? "full"}
                      onChangeWidth={(w) => setBlockWidth(b.id, w)}
                      onEdit={() => setEditingId(b.id)}
                      onDelete={() => removeTop(b.id)}
                      label={KIND_LABEL[b.type]}
                    />
                  </>
                )}
              </SortableBlock>
            ))}

            {/* AddBlockRow tar hela bredden */}
            <div className="col-span-12">
              <AddBlockRow onAdd={addTop} />
            </div>
          </article>
        </SortableContext>
      </RootDroppable>

      <DragOverlay>
        {draggedBlock ? (
          <div className="opacity-90 bg-white border-2 border-skin-accent rounded-[12px] p-3 shadow-2xl">
            <div className="text-[10px] uppercase tracking-[0.06em] font-semibold text-skin-muted">
              {KIND_LABEL[draggedBlock.type]}
            </div>
            <div className="text-[13px] font-semibold text-skin-ink line-clamp-1">
              {describeBlock(draggedBlock)}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function describeBlock(b: Block): string {
  if (b.type === "heading" || b.type === "paragraph") return b.text || `(${KIND_LABEL[b.type]})`;
  if (b.type === "factbox") return b.title || "Fakta";
  if (b.type === "button") return b.text || "Knapp";
  if (b.type === "documents") return b.title || "Dokument";
  if (b.type === "instagram") return b.username ? `@${b.username}` : "Instagram";
  if (b.type === "columns") return `Kolumner · ${b.layout}`;
  if (b.type === "divider") return "Avdelare";
  if (b.type === "form") return "Formulär";
  return KIND_LABEL[b.type];
}

// ─── Droppables och sortable items ──────────────────────────────────────────

function RootDroppable({ children }: { children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id: ROOT_ID });
  return <div ref={setNodeRef}>{children}</div>;
}

function SortableBlock({ id, widthClass, children }: { id: string; widthClass: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.4 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style} className={`relative group ${widthClass}`}>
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
  currentWidth: BlockWidth;
  onChangeWidth: (w: BlockWidth) => void;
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
      <select
        value={props.currentWidth}
        onChange={(e) => props.onChangeWidth(e.target.value as BlockWidth)}
        aria-label="Bredd"
        className="bg-transparent text-skin-cream text-[11px] font-semibold border border-white/20 rounded px-1 py-0.5 focus:outline-none"
      >
        {WIDTHS.map((w) => (
          <option key={w} value={w} className="text-skin-ink">{BLOCK_WIDTH_LABEL[w]}</option>
        ))}
      </select>
      <IconBtn onClick={props.onEdit} label="Redigera">
        <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
        </svg>
      </IconBtn>
      <IconBtn onClick={props.onDelete} label="Ta bort">×</IconBtn>
    </div>
  );
}

function IconBtn({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-30 text-sm">
      {children}
    </button>
  );
}

function AddBlockRow({ onAdd }: { onAdd: (k: BlockKind) => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <div className="mt-2">
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-dashed border-skin-ink rounded-full text-sm font-semibold text-skin-ink">
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          Lägg till block
        </button>
      </div>
    );
  }
  return (
    <div className="mt-2 flex flex-wrap gap-2 p-3 bg-skin-cream border border-skin-border rounded-[14px]">
      {KINDS.map((k) => (
        <button key={k} onClick={() => { onAdd(k); setOpen(false); }} className="px-3 py-1.5 bg-white border border-skin-border rounded-full text-[12.5px] font-semibold text-skin-ink hover:bg-skin-cream">
          + {KIND_LABEL[k]}
        </button>
      ))}
      <button onClick={() => setOpen(false)} className="ml-auto text-[12.5px] text-skin-muted underline underline-offset-2">Avbryt</button>
    </div>
  );
}

// ─── Columns container ──────────────────────────────────────────────────────

interface ColumnsContainerProps {
  block: ColumnsBlock;
  uploadPrefix: string;
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  onEditWrapper: () => void;
  onDeleteWrapper: () => void;
  onPatchInner: (id: string, patch: Partial<Block>) => void;
  onCommit: () => void;
  onAddToColumn: (parentId: string, colIdx: number, kind: BlockKind) => void;
  onRemoveInner: (id: string) => void;
}

function ColumnsContainer({
  block, uploadPrefix, editingId, setEditingId, onEditWrapper, onDeleteWrapper,
  onPatchInner, onCommit, onAddToColumn, onRemoveInner,
}: ColumnsContainerProps) {
  const cols = block.layout === "3-col" ? 3 : 2;
  const gridCls = cols === 3 ? "mt-8 grid gap-6 md:grid-cols-3" : "mt-8 grid gap-6 md:grid-cols-2";

  return (
    <div className="relative border-[1.5px] border-dashed border-skin-border rounded-[16px] px-3 pb-3 pt-6 mt-6">
      <div className="absolute top-2 left-3 text-[10px] font-semibold text-skin-muted uppercase tracking-[0.06em]">
        Kolumner · {cols} st · dra block hit
      </div>
      <div className="absolute top-1 right-2 flex items-center gap-1 bg-skin-ink text-skin-cream rounded-full px-2 py-1 shadow">
        <button type="button" onClick={onEditWrapper} aria-label="Ändra layout" className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/15">
          <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" onClick={onDeleteWrapper} aria-label="Ta bort kolumner" className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/15 text-sm">×</button>
      </div>
      <div className={gridCls}>
        {block.columns.map((col, i) => (
          <ColumnDroppable
            key={i}
            parentId={block.id}
            colIdx={i}
            blocks={col}
            uploadPrefix={`${uploadPrefix}/kol-${i}`}
            editingId={editingId}
            setEditingId={setEditingId}
            onPatchInner={onPatchInner}
            onCommit={onCommit}
            onAdd={(kind) => onAddToColumn(block.id, i, kind)}
            onRemove={onRemoveInner}
          />
        ))}
      </div>
    </div>
  );
}

function ColumnDroppable({
  parentId, colIdx, blocks, uploadPrefix, editingId, setEditingId,
  onPatchInner, onCommit, onAdd, onRemove,
}: {
  parentId: string; colIdx: number; blocks: Block[]; uploadPrefix: string;
  editingId: string | null; setEditingId: (id: string | null) => void;
  onPatchInner: (id: string, patch: Partial<Block>) => void;
  onCommit: () => void;
  onAdd: (kind: BlockKind) => void;
  onRemove: (id: string) => void;
}) {
  const id = containerId({ kind: "col", parentId, colIdx });
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col min-h-[80px] rounded-[12px] p-2 transition ${
        isOver ? "bg-skin-accent/20 outline outline-2 outline-skin-accent" : "bg-skin-bg/40"
      }`}
    >
      <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
        {blocks.map((b) => (
          <SortableBlock key={b.id} id={b.id} widthClass="">
            {editingId === b.id ? (
              <BlockForm
                block={b}
                uploadPrefix={uploadPrefix}
                onChange={(p) => onPatchInner(b.id, p)}
                onSave={() => { onCommit(); setEditingId(null); }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div className="relative group">
                <BlockRenderer block={b} />
                <AdminBlockBar
                  currentWidth={b.width ?? "full"}
                  onChangeWidth={() => { /* ingen bredd-styrning inuti kolumner */ }}
                  onEdit={() => setEditingId(b.id)}
                  onDelete={() => onRemove(b.id)}
                  label={KIND_LABEL[b.type]}
                />
              </div>
            )}
          </SortableBlock>
        ))}
      </SortableContext>
      {blocks.length === 0 && (
        <div className="py-6 text-center text-[11.5px] text-skin-muted italic">
          Tom kolumn — dra ett block hit eller använd knappen
        </div>
      )}
      <ColumnAddButton onAdd={onAdd} />
    </div>
  );
}

function ColumnAddButton({ onAdd }: { onAdd: (k: BlockKind) => void }) {
  const [open, setOpen] = useState(false);
  const KINDS_FOR_COL: BlockKind[] = [
    "heading", "paragraph", "image", "gallery", "factbox", "button",
    "documents", "instagram", "form", "divider",
  ];
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="mt-3 self-start inline-flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-dashed border-skin-ink/70 rounded-full text-[11.5px] font-semibold text-skin-ink">
        + Block i kolumn
      </button>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap gap-1.5 p-2 bg-skin-cream border border-skin-border rounded-[12px]">
      {KINDS_FOR_COL.map((k) => (
        <button key={k} onClick={() => { onAdd(k); setOpen(false); }} className="px-2.5 py-1 bg-white border border-skin-border rounded-full text-[11px] font-semibold text-skin-ink">
          + {KIND_LABEL[k]}
        </button>
      ))}
      <button onClick={() => setOpen(false)} className="ml-auto text-[11px] text-skin-muted underline">Avbryt</button>
    </div>
  );
}
