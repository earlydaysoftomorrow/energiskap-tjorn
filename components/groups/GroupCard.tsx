import Link from "next/link";
import { transformedUrl } from "@/lib/media/storage";
import type { GroupKind, GroupStatus } from "@/lib/types/database";

const KIND_LABEL: Record<GroupKind, string> = {
  energigemenskap: "Energigemenskap",
  arbetsgrupp: "Arbetsgrupp",
  natverk: "Nätverk",
  annat: "Grupp",
};

const STATUS_BADGE: Record<GroupStatus, string | null> = {
  proposed: "Föreslagen",
  active: null,
  archived: "Arkiverad",
};

interface Props {
  group: {
    slug: string;
    title: string;
    summary: string;
    cover_image_path: string | null;
    kind: GroupKind;
    status: GroupStatus;
  };
}

export function GroupCard({ group }: Props) {
  const img = transformedUrl(group.cover_image_path, { width: 480, height: 300, resize: "cover" });
  const badge = STATUS_BADGE[group.status];

  return (
    <Link
      href={`/tjorn/grupper/${group.slug}`}
      className="group block bg-skin-surface border border-skin-border rounded-[18px] overflow-hidden no-underline transition hover:shadow-[0_8px_24px_rgba(20,32,40,0.08)]"
    >
      <div className="aspect-[16/10] bg-gradient-to-br from-skin-forest to-skin-sea relative">
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover" />
        )}
      </div>
      <div className="p-4 md:p-5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-block bg-skin-cream border border-skin-border px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold text-skin-primary uppercase tracking-[0.04em]">
            {KIND_LABEL[group.kind]}
          </span>
          {badge && (
            <span className="inline-block bg-skin-accent/20 border border-skin-accent/60 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold text-skin-ink">
              {badge}
            </span>
          )}
        </div>
        <h3 className="mt-2 font-serif text-[19px] font-semibold text-skin-ink leading-[1.25]">
          {group.title}
        </h3>
        {group.summary && (
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-skin-ink/80">
            {group.summary}
          </p>
        )}
      </div>
    </Link>
  );
}
