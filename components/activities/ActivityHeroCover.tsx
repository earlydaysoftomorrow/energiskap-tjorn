"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";

interface Props {
  activityId: string;
  slug: string;
  currentPath: string | null;
  canEdit: boolean;
}

export function ActivityHeroCover({ activityId, slug, currentPath, canEdit }: Props) {
  const router = useRouter();

  async function save(path: string) {
    const supabase = createClient();
    await supabase.from("activities").update({ cover_image_path: path }).eq("id", activityId);
    router.refresh();
  }

  const bgUrl = currentPath
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/render/image/public/energiskap-tjorn/${currentPath}?width=2400&quality=84&resize=cover`
    : null;

  return (
    <div
      className="relative w-full h-[280px] md:h-[380px] bg-gradient-to-br from-skin-sea to-skin-ink overflow-hidden"
      style={bgUrl ? { backgroundImage: `url(${bgUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-skin-bg"
      />
      {canEdit && (
        <div className="absolute top-4 right-4">
          <ImageUpload pathPrefix={`aktiviteter/${slug}/omslag`} label="Byt hero-bild" compact onUploaded={save} />
        </div>
      )}
    </div>
  );
}
