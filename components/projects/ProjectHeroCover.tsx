"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/media/ImageUpload";

interface Props {
  projectId: string;
  slug: string;
  currentPath: string | null;
  canEdit: boolean;
}

export function ProjectHeroCover({ projectId, slug, currentPath, canEdit }: Props) {
  const router = useRouter();

  async function save(path: string) {
    const supabase = createClient();
    await supabase.from("projects").update({ cover_image_path: path }).eq("id", projectId);
    router.refresh();
  }

  const bgUrl = currentPath
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/render/image/public/energiskap-tjorn/${currentPath}?width=2400&quality=84&resize=cover`
    : null;

  return (
    <div
      className="relative w-full h-[320px] md:h-[440px] bg-gradient-to-br from-skin-forest to-skin-sea overflow-hidden"
      style={bgUrl ? { backgroundImage: `url(${bgUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
    >
      {/* subtle dark gradient at bottom for legibility of subsequent content */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-skin-bg"
      />
      {canEdit && (
        <div className="absolute top-4 right-4">
          <ImageUpload pathPrefix={`projekt/${slug}/omslag`} label="Byt hero-bild" compact onUploaded={save} />
        </div>
      )}
    </div>
  );
}
