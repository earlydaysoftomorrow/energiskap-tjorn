"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createClient } from "@/lib/supabase/client";
import { newId, type HomeSection, type HomeSectionType } from "@/lib/cms/blocks";

interface Props {
  pageId: string;
  initial: HomeSection[];
  /**
   * När true: rendera endast listan + "lägg till"-knappen, utan aside-wrapper
   * eller intro-rubrik. Används när editorn integreras i admin-sidan.
   */
  inline?: boolean;
}

const TYPE_LABEL: Record<HomeSectionType, string> = {
  feed: "Inläggsflöde",
  projects: "Projekt",
  activities: "Aktiviteter",
  groups: "Grupper",
};

export function HomeSectionsEditor({ pageId, initial, inline = false }: Props) {
  const router = useRouter();
  const [sections, setSections] = useState<HomeSection[]>(initial);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  async function persist(next: HomeSection[]) {
    setSections(next);
    const supabase = createClient();
    await supabase.from("pages").update({ home_sections: next }).eq("id", pageId);
    router.refresh();
  }

  function patch(id: string, p: Partial<HomeSection>) {
    void persist(sections.map((s) => (s.id === id ? { ...s, ...p } : s)));
  }
  function remove(id: string) {
    void persist(sections.filter((s) => s.id !== id));
  }
  function add(type: HomeSectionType) {
    const defaults: Record<HomeSectionType, { title: string; limit?: number }> = {
      feed: { title: "Senaste inlägg" },
      projects: { title: "Våra projekt", limit: 6 },
      activities: { title: "Kommande aktiviteter", limit: 4 },
      groups: { title: "Grupper", limit: 3 },
    };
    void persist([
      ...sections,
      { id: newId("sec"), type, visible: true, ...defaults[type] },
    ]);
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = sections.findIndex((s) => s.id === active.id);
    const newIdx = sections.findIndex((s) => s.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    void persist(arrayMove(sections, oldIdx, newIdx));
  }

  const innerContent = (
    <>
      {!inline && (
        <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
          <div>
            <div className="text-xs font-semibold text-skin-muted uppercase tracking-[0.08em]">Admin</div>
            <h3 className="font-serif text-xl md:text-2xl font-semibold text-skin-ink">Startsidans sektioner</h3>
            <p className="text-sm text-skin-muted mt-1">Dra för att ändra ordning. Dölj enskilda sektioner med toggle.</p>
          </div>
          <AddSectionMenu onAdd={add} />
        </div>
      )}
      {inline && (
        <div className="flex justify-end mb-3">
          <AddSectionMenu onAdd={add} />
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-2">
            {sections.map((s) => (
              <SortableSectionRow
                key={s.id}
                section={s}
                onPatch={(p) => patch(s.id, p)}
                onRemove={() => remove(s.id)}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </>
  );

  if (inline) return <div>{innerContent}</div>;

  return (
    <aside className="max-w-6xl mx-auto px-5 md:px-14 py-8 border-t border-skin-border">
      <div className="bg-skin-cream border-2 border-dashed border-skin-ink rounded-[18px] p-5 md:p-6">
        {innerContent}
      </div>
    </aside>
  );
}

function SortableSectionRow({
  section,
  onPatch,
  onRemove,
}: {
  section: HomeSection;
  onPatch: (p: Partial<HomeSection>) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="bg-white border border-skin-border rounded-[12px] p-3 flex items-center gap-3"
    >
      <button
        {...attributes}
        {...listeners}
        aria-label="Dra för att flytta"
        className="w-7 h-7 flex items-center justify-center rounded-full text-skin-muted cursor-grab active:cursor-grabbing hover:bg-skin-cream"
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
      <div className="flex-shrink-0 w-24">
        <div className="text-[10px] font-semibold text-skin-muted uppercase tracking-[0.06em]">Typ</div>
        <div className="text-[13px] font-semibold text-skin-ink">{TYPE_LABEL[section.type]}</div>
      </div>
      <input
        type="text"
        value={section.title}
        onChange={(e) => onPatch({ title: e.target.value })}
        className="flex-1 min-w-0 px-3 py-1.5 border border-skin-border rounded-full text-sm bg-white"
        placeholder="Rubrik för sektionen"
      />
      {section.type !== "feed" && (
        <label className="flex items-center gap-1 text-[11px] text-skin-muted">
          Antal
          <input
            type="number"
            min={1}
            max={24}
            value={section.limit ?? ""}
            onChange={(e) => onPatch({ limit: e.target.value ? Number(e.target.value) : undefined })}
            className="w-14 px-2 py-1 border border-skin-border rounded text-sm bg-white"
          />
        </label>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={section.visible}
        onClick={() => onPatch({ visible: !section.visible })}
        className={`relative w-10 h-5 rounded-full transition flex-shrink-0 ${section.visible ? "bg-skin-ink" : "bg-skin-border"}`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-skin-cream transition ${
            section.visible ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
      <button
        onClick={onRemove}
        aria-label="Ta bort"
        className="w-7 h-7 rounded-full text-skin-muted hover:bg-skin-cream"
      >
        ×
      </button>
    </li>
  );
}

function AddSectionMenu({ onAdd }: { onAdd: (t: HomeSectionType) => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-skin-ink text-skin-cream rounded-full text-[12.5px] font-semibold"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        Lägg till sektion
      </button>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {(Object.keys(TYPE_LABEL) as HomeSectionType[]).map((t) => (
        <button
          key={t}
          onClick={() => {
            onAdd(t);
            setOpen(false);
          }}
          className="px-3 py-1.5 bg-white border border-skin-border rounded-full text-[12px] font-semibold text-skin-ink"
        >
          + {TYPE_LABEL[t]}
        </button>
      ))}
      <button onClick={() => setOpen(false)} className="text-[12px] text-skin-muted underline">
        Avbryt
      </button>
    </div>
  );
}
