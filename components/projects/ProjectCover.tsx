"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { transformedUrl } from "@/lib/media/storage";
import { ImageUpload } from "@/components/media/ImageUpload";

interface Props {
  projectId: string;
  slug: string;
  currentPath: string | null;
  canEdit: boolean;
}

export function ProjectCover({ projectId, slug, currentPath, canEdit }: Props) {
  const router = useRouter();
  const cover = transformedUrl(currentPath, { width: 1800, resize: "cover" });

  async function save(path: string) {
    const supabase = createClient();
    await supabase.from("projects").update({ cover_image_path: path }).eq("id", projectId);
    router.refresh();
  }

  return (
    <div className="relative rounded-[22px] overflow-hidden aspect-[16/9] bg-gradient-to-br from-skin-forest to-skin-sea mb-7">
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" />
      )}
      {canEdit && (
        <div className="absolute top-4 right-4">
          <ImageUpload pathPrefix={`projekt/${slug}/omslag`} label="Byt omslag" compact onUploaded={save} />
        </div>
      )}
    </div>
  );
}
