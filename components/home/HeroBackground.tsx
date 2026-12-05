"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { publicUrl } from "@/lib/media/storage";
import { ImageUpload } from "@/components/media/ImageUpload";
import { HeroIllustration } from "./HeroIllustration";

interface Props {
  pageId: string;
  heroImagePath: string | null;
  canEdit: boolean;
}

export function HeroBackground({ pageId, heroImagePath, canEdit }: Props) {
  const router = useRouter();
  const imgUrl = publicUrl(heroImagePath);

  async function savePath(newPath: string) {
    const supabase = createClient();
    await supabase.from("pages").update({ hero_image_path: newPath }).eq("id", pageId);
    router.refresh();
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      {imgUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imgUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <HeroIllustration />
      )}
      {canEdit && (
        <div className="absolute top-24 md:top-28 right-36 md:right-40 z-40">
          <ImageUpload
            pathPrefix={`hero/${pageId}`}
            label="Byt bakgrund"
            onUploaded={savePath}
            compact
          />
        </div>
      )}
    </div>
  );
}
