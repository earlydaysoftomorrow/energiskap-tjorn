import type { CSSProperties } from "react";
import { transformedUrl, publicUrl } from "@/lib/media/storage";
import type { Block, ColumnsBlock, DocumentsBlock, InstagramBlock, DividerBlock, FormBlock } from "@/lib/cms/blocks";
import { stripTagsServerSide } from "@/lib/cms/sanitizeHtml";
import { FormBlockRenderer } from "./forms/FormBlockRenderer";

interface Props {
  block: Block;
}

function textStyle(b: { color?: string; align?: "left" | "center" | "right" }): CSSProperties {
  const style: CSSProperties = {};
  if (b.color) style.color = b.color;
  if (b.align) style.textAlign = b.align;
  return style;
}

export function BlockRenderer({ block: b }: Props) {
  if (b.type === "heading") {
    const cls =
      b.level === 1
        ? "font-serif font-semibold text-skin-ink mt-10 first:mt-0 -tracking-[0.5px] leading-[1.1] [&_a]:underline [&_a]:text-skin-sea"
        : b.level === 2
          ? "font-serif font-semibold text-skin-ink mt-10 leading-[1.2] [&_a]:underline [&_a]:text-skin-sea"
          : "font-serif font-semibold text-skin-ink mt-8 leading-[1.25] [&_a]:underline [&_a]:text-skin-sea";
    const style = textStyle(b);
    const html = stripTagsServerSide(b.text);
    if (b.level === 1) return <h1 className={cls} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
    if (b.level === 2) return <h2 className={cls} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
    return <h3 className={cls} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  if (b.type === "paragraph") {
    return (
      <p
        className="mt-4 leading-[1.6] text-skin-ink [&_a]:underline [&_a]:text-skin-sea"
        style={textStyle(b)}
        dangerouslySetInnerHTML={{ __html: stripTagsServerSide(b.text) }}
      />
    );
  }

  if (b.type === "image") {
    const url = transformedUrl(b.path, { width: 1400, resize: "contain" });
    if (!url) return null;
    return (
      <figure className="mt-8 first:mt-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={b.alt} className="w-full h-auto rounded-skin border border-skin-border" />
        {b.caption && <figcaption className="mt-2 text-[13px] text-skin-muted italic">{b.caption}</figcaption>}
      </figure>
    );
  }

  if (b.type === "gallery") {
    if (b.images.length === 0) return null;
    return (
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {b.images.map((img, i) => {
          const url = transformedUrl(img.path, { width: 900, resize: "cover" });
          if (!url) return null;
          return (
            <figure key={`${img.path}-${i}`} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={img.alt ?? ""} className="w-full h-full object-cover rounded-skin border border-skin-border" />
              {img.caption && <figcaption className="mt-1.5 text-[12px] text-skin-muted italic">{img.caption}</figcaption>}
            </figure>
          );
        })}
      </div>
    );
  }

  if (b.type === "factbox") {
    return (
      <aside className="mt-8 bg-skin-cream border border-skin-border rounded-[18px] p-5 md:p-6">
        <div className="text-xs tracking-[0.08em] uppercase font-semibold text-skin-primary">
          {b.title || "Fakta"}
        </div>
        <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {b.facts.map((f) => (
            <div key={f.id} className="flex flex-col py-1 border-b border-skin-border/60">
              <dt className="text-[11.5px] font-semibold text-skin-muted uppercase tracking-[0.04em]">{f.label}</dt>
              <dd className="mt-0.5 text-[15px] text-skin-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </aside>
    );
  }

  if (b.type === "button") {
    return <a href={b.href} className="site-btn mt-6">{b.text}</a>;
  }

  if (b.type === "columns") return <ColumnsRenderer block={b} />;
  if (b.type === "documents") return <DocumentsRenderer block={b} />;
  if (b.type === "instagram") return <InstagramRenderer block={b} />;
  if (b.type === "divider") return <DividerRenderer block={b} />;
  if (b.type === "form") return <FormBlockRenderer block={b} />;

  return null;
}

function ColumnsRenderer({ block }: { block: ColumnsBlock }) {
  const cols = block.layout === "3-col" ? 3 : 2;
  const gridCls = cols === 3 ? "mt-8 grid gap-6 md:grid-cols-3" : "mt-8 grid gap-6 md:grid-cols-2";
  return (
    <div className={gridCls}>
      {block.columns.map((col, i) => (
        <div key={i} className="flex flex-col">
          {col.map((inner) => (
            <BlockRenderer key={inner.id} block={inner} />
          ))}
        </div>
      ))}
    </div>
  );
}

function DocumentsRenderer({ block }: { block: DocumentsBlock }) {
  if (block.documents.length === 0) return null;
  return (
    <aside className="mt-8 bg-skin-surface border border-skin-border rounded-[18px] p-5 md:p-6">
      <div className="text-xs tracking-[0.08em] uppercase font-semibold text-skin-primary mb-3">
        {block.title || "Dokument"}
      </div>
      <ul className="divide-y divide-skin-border">
        {block.documents.map((d) => {
          const url = publicUrl(d.path);
          const ext = d.name.split(".").pop()?.toLowerCase() ?? "fil";
          const label =
            d.mime?.includes("pdf") || ext === "pdf" ? "PDF"
            : d.mime?.includes("word") || ext === "doc" || ext === "docx" ? "DOC"
            : d.mime?.includes("sheet") || ext === "xls" || ext === "xlsx" ? "XLS"
            : ext.slice(0, 3).toUpperCase();
          return (
            <li key={d.id} className="py-3 flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-9 h-11 bg-skin-ink text-skin-cream rounded-[6px] text-[10px] font-bold tracking-wider flex-shrink-0">
                {label}
              </span>
              <div className="flex-1 min-w-0">
                <a href={url ?? "#"} target="_blank" rel="noreferrer" className="text-skin-ink font-semibold hover:underline no-underline block truncate">
                  {d.name}
                </a>
                {d.size != null && <span className="text-[11.5px] text-skin-muted font-mono">{formatBytes(d.size)}</span>}
              </div>
              {url && (
                <a href={url} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-skin-ink text-skin-cream rounded-full text-[12px] font-semibold no-underline">
                  Öppna
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} kB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function InstagramRenderer({ block }: { block: InstagramBlock }) {
  const username = block.username.trim();
  if (!username && block.posts.length === 0) return null;
  const validPosts = block.posts.filter((p) => /instagram\.com\/(p|reel)\//.test(p.url));
  return (
    <aside className="mt-8">
      {block.showProfileCard && username && (
        <a
          href={`https://instagram.com/${username}`} target="_blank" rel="noreferrer"
          className="flex items-center gap-3 p-4 bg-skin-surface border border-skin-border rounded-[16px] no-underline mb-4"
        >
          <span aria-hidden="true" className="w-11 h-11 rounded-[12px] flex items-center justify-center" style={{ background: "linear-gradient(135deg,#FFDC80 0%,#F77737 25%,#F56040 50%,#E1306C 75%,#833AB4 100%)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" stroke="#fff" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="4" stroke="#fff" strokeWidth="1.8" />
              <circle cx="17.5" cy="6.5" r="1.1" fill="#fff" />
            </svg>
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] text-skin-muted font-semibold uppercase tracking-[0.06em]">Instagram</div>
            <div className="text-skin-ink font-semibold font-mono truncate">@{username}</div>
          </div>
          <span className="text-[13px] font-semibold text-skin-primary">Följ →</span>
        </a>
      )}
      {validPosts.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {validPosts.map((p, i) => (
            <div key={`${p.url}-${i}`} className="aspect-square bg-skin-cream border border-skin-border rounded-[14px] overflow-hidden relative">
              <iframe
                src={`${p.url.split("?")[0].replace(/\/$/, "")}/embed`}
                title="Instagram-inlägg" allow="encrypted-media"
                className="absolute inset-0 w-full h-full" style={{ border: 0 }}
              />
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}

function DividerRenderer({ block }: { block: DividerBlock }) {
  if (block.kind === "space") {
    return <div style={{ height: `${block.size}px` }} aria-hidden="true" />;
  }
  if (block.kind === "ornament") {
    return (
      <div className="my-10 flex items-center justify-center" aria-hidden="true">
        <span className="flex items-center gap-3 text-skin-muted" style={{ color: block.color ?? undefined }}>
          <span style={{ display: "block", width: 80, height: 1, background: "currentColor", opacity: 0.4 }} />
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2l2.5 6.5L21 10l-5.5 4.5L17 22l-5-3.5L7 22l1.5-7.5L3 10l6.5-1.5z" fill="currentColor" opacity="0.7" />
          </svg>
          <span style={{ display: "block", width: 80, height: 1, background: "currentColor", opacity: 0.4 }} />
        </span>
      </div>
    );
  }
  return (
    <hr
      className="my-10 border-0"
      style={{ height: `${block.size}px`, background: block.color ?? "var(--skin-border)" }}
    />
  );
}
