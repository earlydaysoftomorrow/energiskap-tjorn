import type { HomeSection } from "@/lib/cms/blocks";
import { HomeFeedSection } from "./sections/HomeFeedSection";
import { HomeProjectsSection } from "./sections/HomeProjectsSection";
import { HomeActivitiesSection } from "./sections/HomeActivitiesSection";
import { HomeGroupsSection } from "./sections/HomeGroupsSection";

export function HomeSections({ sections }: { sections: HomeSection[] }) {
  return (
    <>
      {sections
        .filter((s) => s.visible)
        .map((s) => {
          if (s.type === "feed")
            return <HomeFeedSection key={s.id} title={s.title} limit={s.limit} />;
          if (s.type === "projects")
            return <HomeProjectsSection key={s.id} title={s.title} limit={s.limit} />;
          if (s.type === "activities")
            return <HomeActivitiesSection key={s.id} title={s.title} limit={s.limit} />;
          if (s.type === "groups")
            return <HomeGroupsSection key={s.id} title={s.title} limit={s.limit} />;
          return null;
        })}
    </>
  );
}
