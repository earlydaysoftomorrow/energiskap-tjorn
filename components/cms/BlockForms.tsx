"use client";

import { useEffect, useRef, useState } from "react";
import {
  newId,
  type Block,
  type HeadingBlock,
  type ParagraphBlock,
  type ImageBlock,
  type GalleryBlock,
  type FactBoxBlock,
  type ButtonBlock,
  type ColumnsBlock,
  type DocumentsBlock,
  type InstagramBlock,
  type DocumentFile,
  type DividerBlock,
  type DividerKind,
  type FormBlock,
} from "@/lib/cms/blocks";
import { ColorPicker } from "./ColorPicker";
import { ImageUpload } from "@/components/media/ImageUpload";
import { transformedUrl, STORAGE_BUCKET } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/client";
import { FormBuilder } from "./forms/FormBuilder";

const KIND_LABEL: Record<Block["type"], string> = {
  heading: "Rubrik",
  paragraph: "Text",
  image: "Bild",
  gallery: "Bildgalleri",
  factbox: "Faktaruta",
  button: "Knapp",
  columns: "Kolumner",
  documents: "Dokument",
  instagram: "Instagram",
  divider: "Avdelare",
  form: "Formulär",
};

interface Props {
  block: Block;
  uploadPrefix: string;
  onChange: (patch: Partial<Block>) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function BlockForm({ block, uploadPrefix, onChange, onSave, onCancel }: Props) {
  return (
    <div className="my-6 bg-skin-cream border-2 border-skin-accent rounded-[16px] p-4 md:p-5">
      <div className="text-xs font-semibold text-skin-muted uppercase tracking-[0.06em] mb-3">
        Redigerar: {KIND_LABEL[block.type]}
      </div>

      {block.type === "heading" && (
        <HeadingForm block={block} onChange={onChange as (p: Partial<HeadingBlock>) => void} />
      )}
      {block.type === "paragraph" && (
        <ParagraphForm block={block} onChange={onChange as (p: Partial<ParagraphBlock>) => void} />
      )}
      {block.type === "image" && (
        <ImageForm block={block} uploadPrefix={uploadPrefix} onChange={onChange as (p: Partial<ImageBlock>) => void} />
      )}
      {block.type === "gallery" && (
        <GalleryForm block={block} uploadPrefix={uploadPrefix} onChange={onChange as (p: Partial<GalleryBlock>) => void} />
      )}
      {block.type === "factbox" && (
        <FactBoxForm block={block} onChange={onChange as (p: Partial<FactBoxBlock>) => void} />
      )}
      {block.type === "button" && (
        <ButtonForm block={block} onChange={onChange as (p: Partial<ButtonBlock>) => void} />
      )}
      {block.type === "columns" && (
        <ColumnsLayoutForm block={block} onChange={onChange as (p: Partial<ColumnsBlock>) => void} />
      )}
      {block.type === "divider" && (
        <DividerForm block={block} onChange={onChange as (p: Partial<DividerBlock>) => void} />
      )}
      {block.type === "form" && (
        <FormBlockForm block={block} onChange={onChange as (p: Partial<FormBlock>) => void} />
      )}
      {block.type === "documents" && (
        <DocumentsForm block={block} uploadPrefix={uploadPrefix} onChange={onChange as (p: Partial<DocumentsBlock>) => void} />
      )}
      {block.type === "instagram" && (
        <InstagramForm block={block} onChange={onChange as (p: Partial<InstagramBlock>) => void} />
      )}

      <div className="mt-4 flex items-center justify-end gap-2">
        <button onClick={onCancel} className="px-4 py-2 text-skin-ink rounded-full font-semibold text-sm">
          Avbryt
        </button>
        <button onClick={onSave} className="px-5 py-2 bg-skin-ink text-skin-cream rounded-full font-semibold text-sm">
          Klar
        </button>
      </div>
    </div>
  );
}

function HeadingForm({ block, onChange }: { block: HeadingBlock; onChange: (p: Partial<HeadingBlock>) => void }) {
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
        <ColorPicker value={block.color} onChange={(c) => onChange({ color: c })} label="Textfärg" />
      </div>
    </div>
  );
}

function ParagraphForm({ block, onChange }: { block: ParagraphBlock; onChange: (p: Partial<ParagraphBlock>) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <textarea
        value={block.text}
        onChange={(e) => onChange({ text: e.target.value })}
        rows={6}
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-[17px] leading-[1.6] resize-y"
      />
      <ColorPicker value={block.color} onChange={(c) => onChange({ color: c })} label="Textfärg" />
    </div>
  );
}

function ImageForm({ block, uploadPrefix, onChange }: { block: ImageBlock; uploadPrefix: string; onChange: (p: Partial<ImageBlock>) => void }) {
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
      <ImageUpload pathPrefix={`${uploadPrefix}/bild`} label={block.path ? "Byt bild" : "Ladda upp bild"} onUploaded={(path) => onChange({ path })} />
      <input type="text" value={block.alt} onChange={(e) => onChange({ alt: e.target.value })} placeholder="Alt-text" className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm" />
      <input type="text" value={block.caption ?? ""} onChange={(e) => onChange({ caption: e.target.value || undefined })} placeholder="Bildtext" className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm" />
    </div>
  );
}

function GalleryForm({ block, uploadPrefix, onChange }: { block: GalleryBlock; uploadPrefix: string; onChange: (p: Partial<GalleryBlock>) => void }) {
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
              <button type="button" onClick={() => onChange({ images: block.images.filter((_, idx) => idx !== i) })} aria-label="Ta bort" className="absolute top-1 right-1 w-7 h-7 rounded-full bg-skin-ink/80 text-skin-cream text-xs">
                ×
              </button>
              <input
                type="text"
                value={img.caption ?? ""}
                onChange={(e) => {
                  const next = block.images.map((it, idx) => (idx === i ? { ...it, caption: e.target.value || undefined } : it));
                  onChange({ images: next });
                }}
                placeholder="Bildtext"
                className="w-full px-2 py-1.5 border-t border-skin-border bg-white text-xs"
              />
            </div>
          );
        })}
      </div>
      <ImageUpload pathPrefix={`${uploadPrefix}/galleri`} label="Lägg till bild i galleri" onUploaded={(path) => onChange({ images: [...block.images, { path }] })} />
    </div>
  );
}

function FactBoxForm({ block, onChange }: { block: FactBoxBlock; onChange: (p: Partial<FactBoxBlock>) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <input type="text" value={block.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="Faktarutans rubrik" className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white font-semibold text-sm" />
      <div className="flex flex-col gap-2">
        {block.facts.map((f, i) => (
          <div key={f.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
            <input type="text" value={f.label} onChange={(e) => { const next = block.facts.map((it, idx) => (idx === i ? { ...it, label: e.target.value } : it)); onChange({ facts: next }); }} placeholder="Rubrik" className="px-3 py-2 rounded-xl border border-skin-border bg-white text-sm" />
            <input type="text" value={f.value} onChange={(e) => { const next = block.facts.map((it, idx) => (idx === i ? { ...it, value: e.target.value } : it)); onChange({ facts: next }); }} placeholder="Fakta" className="px-3 py-2 rounded-xl border border-skin-border bg-white text-sm" />
            <button type="button" onClick={() => onChange({ facts: block.facts.filter((_, idx) => idx !== i) })} aria-label="Ta bort rad" className="w-8 h-8 rounded-full bg-skin-border/70 hover:bg-skin-border text-skin-ink text-sm">×</button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange({ facts: [...block.facts, { id: newId("f"), label: "", value: "" }] })} className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-dashed border-skin-ink rounded-full text-[12.5px] font-semibold text-skin-ink">+ Lägg till rad</button>
    </div>
  );
}

function ButtonForm({ block, onChange }: { block: ButtonBlock; onChange: (p: Partial<ButtonBlock>) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <input type="text" value={block.text} onChange={(e) => onChange({ text: e.target.value })} placeholder="Knapp­text" className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm" />
      <input type="text" value={block.href} onChange={(e) => onChange({ href: e.target.value })} placeholder="URL eller /sökväg" className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm font-mono" />
      <label className="text-[11px] font-semibold text-skin-ink flex items-center gap-2">
        Stil
        <select value={block.variant} onChange={(e) => onChange({ variant: e.target.value as "primary" | "secondary" })} className="px-2 py-1 rounded border border-skin-border bg-white text-sm">
          <option value="primary">Framhävd</option>
          <option value="secondary">Mjuk</option>
        </select>
      </label>
    </div>
  );
}

function ColumnsLayoutForm({ block, onChange }: { block: ColumnsBlock; onChange: (p: Partial<ColumnsBlock>) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <label className="text-[11px] font-semibold text-skin-ink flex items-center gap-2">
        Antal kolumner
        <select
          value={block.layout}
          onChange={(e) => {
            const newLayout = e.target.value as "2-col" | "3-col";
            const cols =
              newLayout === "3-col"
                ? block.columns.length < 3
                  ? [...block.columns, []]
                  : block.columns.slice(0, 3)
                : block.columns.slice(0, 2);
            onChange({ layout: newLayout, columns: cols });
          }}
          className="px-2 py-1 rounded border border-skin-border bg-white text-sm"
        >
          <option value="2-col">Två kolumner</option>
          <option value="3-col">Tre kolumner</option>
        </select>
      </label>
      <p className="text-[11.5px] text-skin-muted leading-[1.5]">
        Själva innehållet i kolumnerna redigeras på själva sidan — stäng
        formuläret och använd »+ Lägg till block« inuti varje kolumn.
      </p>
    </div>
  );
}

function DocumentsForm({ block, uploadPrefix, onChange }: { block: DocumentsBlock; uploadPrefix: string; onChange: (p: Partial<DocumentsBlock>) => void }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function uploadFile(file: File) {
    setBusy(true);
    setErr(null);
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const key = `${uploadPrefix}/dokument/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(key, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
      if (error) throw error;
      const doc: DocumentFile = {
        id: newId("doc"),
        name: file.name,
        path: key,
        size: file.size,
        mime: file.type || undefined,
      };
      onChange({ documents: [...block.documents, doc] });
    } catch (e) {
      console.error("[DocumentsForm] upload failed", e);
      setErr(e instanceof Error ? e.message : "Uppladdning misslyckades.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        type="text"
        value={block.title}
        onChange={(e) => onChange({ title: e.target.value })}
        placeholder="Rubrik för dokument­listan"
        className="w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white font-semibold text-sm"
      />
      <ul className="flex flex-col gap-2">
        {block.documents.map((d) => (
          <li key={d.id} className="flex items-center gap-3 p-2.5 bg-white border border-skin-border rounded-xl">
            <DocIcon mime={d.mime} name={d.name} />
            <input
              type="text"
              value={d.name}
              onChange={(e) => {
                onChange({
                  documents: block.documents.map((it) => (it.id === d.id ? { ...it, name: e.target.value } : it)),
                });
              }}
              className="flex-1 px-2 py-1 bg-transparent text-sm"
            />
            {d.size != null && <span className="text-[11px] text-skin-muted font-mono">{formatBytes(d.size)}</span>}
            <button
              type="button"
              onClick={() => onChange({ documents: block.documents.filter((it) => it.id !== d.id) })}
              aria-label="Ta bort"
              className="w-7 h-7 rounded-full bg-skin-border/70 text-skin-ink text-sm"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void uploadFile(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-dashed border-skin-ink rounded-full text-[12.5px] font-semibold text-skin-ink disabled:opacity-60"
      >
        {busy ? "Laddar upp …" : "+ Ladda upp dokument"}
      </button>
      {err && <div className="text-[12px] text-[#C76A3F]">{err}</div>}
    </div>
  );
}

function InstagramForm({ block, onChange }: { block: InstagramBlock; onChange: (p: Partial<InstagramBlock>) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <label className="block">
        <span className="text-[11px] font-semibold text-skin-ink">Instagram-användarnamn (utan @)</span>
        <input
          type="text"
          value={block.username}
          onChange={(e) => onChange({ username: e.target.value.replace(/^@/, "").trim() })}
          placeholder="energiskaptjorn"
          className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm font-mono"
        />
      </label>
      <label className="flex items-center gap-2 text-[12px] font-semibold text-skin-ink">
        <input
          type="checkbox"
          checked={block.showProfileCard}
          onChange={(e) => onChange({ showProfileCard: e.target.checked })}
        />
        Visa profilkort med länk
      </label>
      <div>
        <div className="text-[11px] font-semibold text-skin-ink mb-1">Inläggs-URL:er att visa (max 6)</div>
        <ul className="flex flex-col gap-2">
          {block.posts.map((p, i) => (
            <li key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={p.url}
                onChange={(e) => {
                  const next = block.posts.map((it, idx) => (idx === i ? { url: e.target.value } : it));
                  onChange({ posts: next });
                }}
                placeholder="https://www.instagram.com/p/..."
                className="flex-1 px-3 py-2 rounded-xl border border-skin-border bg-white text-sm font-mono"
              />
              <button
                type="button"
                onClick={() => onChange({ posts: block.posts.filter((_, idx) => idx !== i) })}
                className="w-7 h-7 rounded-full bg-skin-border/70 text-skin-ink text-sm"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        {block.posts.length < 6 && (
          <button
            type="button"
            onClick={() => onChange({ posts: [...block.posts, { url: "" }] })}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-dashed border-skin-ink rounded-full text-[12px] font-semibold text-skin-ink"
          >
            + Inläggs­länk
          </button>
        )}
        <p className="mt-2 text-[11.5px] text-skin-muted leading-[1.5]">
          Vi använder Instagrams officiella embed som laddas från instagram.com. Inget API-konto behövs,
          men besökaren måste ha instagram.com oblockerad.
        </p>
      </div>
    </div>
  );
}

function DocIcon({ mime, name }: { mime: string | undefined; name: string }) {
  const ext = name.split(".").pop()?.toLowerCase();
  const label =
    mime?.startsWith("application/pdf") || ext === "pdf"
      ? "PDF"
      : mime?.includes("word") || ext === "docx" || ext === "doc"
        ? "DOC"
        : mime?.includes("sheet") || ext === "xlsx" || ext === "xls"
          ? "XLS"
          : ext?.toUpperCase().slice(0, 3) ?? "FIL";
  return (
    <span className="inline-flex items-center justify-center w-8 h-10 bg-skin-ink text-skin-cream rounded-[4px] text-[9px] font-bold tracking-wider flex-shrink-0">
      {label}
    </span>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} kB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

// ─── Divider ─────────────────────────────────────────────────────────────────

const DIVIDER_LABEL: Record<DividerKind, string> = {
  line: "Horisontell linje",
  space: "Tomt mellanrum",
  ornament: "Ornament med linje",
};

function DividerForm({ block, onChange }: { block: DividerBlock; onChange: (p: Partial<DividerBlock>) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <label className="text-[11px] font-semibold text-skin-ink flex items-center gap-2">
        Typ
        <select
          value={block.kind}
          onChange={(e) => {
            const kind = e.target.value as DividerKind;
            const defaultSize = kind === "space" ? 40 : 1;
            onChange({ kind, size: defaultSize });
          }}
          className="px-2 py-1 rounded border border-skin-border bg-white text-sm"
        >
          {(Object.keys(DIVIDER_LABEL) as DividerKind[]).map((k) => (
            <option key={k} value={k}>{DIVIDER_LABEL[k]}</option>
          ))}
        </select>
      </label>
      <label className="block text-[11px] font-semibold text-skin-ink">
        {block.kind === "space" ? `Höjd ${block.size}px` : `Tjocklek ${block.size}px`}
        <input
          type="range"
          min={block.kind === "space" ? 8 : 1}
          max={block.kind === "space" ? 160 : 8}
          value={block.size}
          onChange={(e) => onChange({ size: Number(e.target.value) })}
          className="w-full"
        />
      </label>
      {block.kind !== "space" && (
        <ColorPicker value={block.color} onChange={(c) => onChange({ color: c })} label="Färg" />
      )}
    </div>
  );
}

// ─── Form block ─────────────────────────────────────────────────────────────

function FormBlockForm({ block, onChange }: { block: FormBlock; onChange: (p: Partial<FormBlock>) => void }) {
  const [forms, setForms] = useState<{ id: string; title: string; slug: string }[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("forms").select("id, title, slug").order("title");
      setForms(data ?? []);
    })();
  }, [block.form_id]);

  return (
    <div className="flex flex-col gap-3">
      <label className="block">
        <span className="text-[11px] font-semibold text-skin-ink">Välj befintligt formulär</span>
        <select
          value={block.form_id ?? ""}
          onChange={(e) => onChange({ form_id: e.target.value || null })}
          className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
        >
          <option value="">— Välj —</option>
          {forms.map((f) => (
            <option key={f.id} value={f.id}>{f.title}</option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-[11px] font-semibold text-skin-ink">Egen rubrik på denna sida (valfritt)</span>
        <input
          type="text"
          value={block.override_title ?? ""}
          onChange={(e) => onChange({ override_title: e.target.value || undefined })}
          placeholder="Lämna tom för att använda formulärets titel"
          className="mt-1 w-full px-3 py-2.5 rounded-xl border border-skin-border bg-white text-sm"
        />
      </label>

      <div className="border-t border-skin-border pt-3">
        <button
          type="button"
          onClick={() => setShowBuilder((s) => !s)}
          className="text-[12px] font-semibold text-skin-primary underline underline-offset-2"
        >
          {showBuilder ? "Dölj formulär­redigeraren" : block.form_id ? "Redigera formuläret" : "Skapa nytt formulär"}
        </button>
      </div>

      {showBuilder && (
        <div className="mt-3 border border-skin-border rounded-[14px] p-4 bg-skin-bg/60">
          <FormBuilder
            formId={block.form_id}
            onFormSaved={(id) => onChange({ form_id: id })}
          />
        </div>
      )}
    </div>
  );
}

export { KIND_LABEL };
