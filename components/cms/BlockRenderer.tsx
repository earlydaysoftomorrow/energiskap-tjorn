import type { CSSProperties } from "react";
import { transformedUrl } from "@/lib/media/storage";
import type { Block, ColumnsBlock } from "@/lib/cms/blocks";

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
        ? "font-serif text-3xl md:text-4xl font-semibold text-skin-ink mt-10 first:mt-0 -tracking-[0.5px]"
        : b.level === 2
          ? "font-serif text-2xl md:text-[28px] font-semibold text-skin-ink mt-10"
          : "font-serif text-xl md:text-[22px] font-semibold text-skin-ink mt-8";
    const style = textStyle(b);
    if (b.level === 1) return <h1 className={cls} style={style}>{b.text}</h1>;
    if (b.level === 2) return <h2 className={cls} style={style}>{b.text}</h2>;
    return <h3 className={cls} style={style}>{b.text}</h3>;
  }

  if (b.type === "paragraph") {
    return (
      <p className="mt-4 text-[17px] leading-[1.6] text-skin-ink" style={textStyle(b)}>
        {b.text}
      </p>
    );
  }

  if (b.type === "image") {
    const url = transformedUrl(b.path, { width: 1400, resize: "contain" });
    if (!url) return null;
    return (
      <figure className="mt-8 first:mt-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={b.alt} className="w-full h-auto rounded-skin border border-skin-border" />
        {b.caption && (
          <figcaption className="mt-2 text-[13px] text-skin-muted italic">{b.caption}</figcaption>
        )}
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
              <img
                src={url}
                alt={img.alt ?? ""}
                className="w-full h-full object-cover rounded-skin border border-skin-border"
              />
              {img.caption && (
                <figcaption className="mt-1.5 text-[12px] text-skin-muted italic">
                  {img.caption}
                </figcaption>
              )}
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
              <dt className="text-[11.5px] font-semibold text-skin-muted uppercase tracking-[0.04em]">
                {f.label}
              </dt>
              <dd className="mt-0.5 text-[15px] text-skin-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </aside>
    );
  }

  if (b.type === "button") {
    const base =
      "inline-block mt-6 px-5 py-3 rounded-full font-semibold no-underline border-2 border-skin-ink";
    const variant =
      b.variant === "primary"
        ? `${base} bg-skin-accent text-skin-ink`
        : `${base} bg-transparent text-skin-ink`;
    return (
      <a href={b.href} className={variant}>
        {b.text}
      </a>
    );
  }

  if (b.type === "columns") {
    return <ColumnsRenderer block={b} />;
  }

  return null;
}

function ColumnsRenderer({ block }: { block: ColumnsBlock }) {
  const cols = block.layout === "3-col" ? 3 : 2;
  const gridCls =
    cols === 3
      ? "mt-8 grid gap-6 md:grid-cols-3"
      : "mt-8 grid gap-6 md:grid-cols-2";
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
