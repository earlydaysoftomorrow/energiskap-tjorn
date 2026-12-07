// Auto-generated types land here via `npm run types:generate`.
// Minimal hand-written shape for the schema we author in 0002–0007.

export type Role = "member" | "editor" | "admin";

export type PostKind = "post" | "activity" | "project_update" | "group_update";

export type ProjectStatus = "planning" | "active" | "paused" | "done";

export type GroupKind = "energigemenskap" | "arbetsgrupp" | "natverk" | "annat";
export type GroupStatus = "proposed" | "active" | "archived";

export type Visibility = "visible" | "hidden" | "archived";
export type ContentWidth = "narrow" | "wide" | "full";

export interface ProfileRow {
  id: string;
  display_name: string;
  role: Role;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface PageRow {
  id: string;
  slug: string;
  title: string;
  blocks: unknown;
  hero_image_path: string | null;
  hero_box: unknown;
  hero_overlay: unknown;
  hero_height: number;
  hero_title_on_image: boolean;
  hero_fade_bottom: boolean;
  in_nav: boolean;
  nav_order: number | null;
  visibility: Visibility;
  home_sections: unknown;
  content_width: ContentWidth;
  background_color: string | null;
  updated_by: string | null;
  updated_at: string;
  created_at: string;
}

export interface PostRow {
  id: string;
  author_id: string;
  kind: PostKind;
  title: string | null;
  body: string;
  image_path: string | null;
  cover_image_path: string | null;
  images: unknown;
  group_slug: string | null;
  published_at: string;
  activitypub_id: string | null;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
}

export interface PostImage {
  path: string;
  alt?: string;
  caption?: string;
}

export interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body_blocks: unknown;
  cover_image_path: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  visibility: Visibility;
  hero_box: unknown;
  hero_overlay: unknown;
  hero_height: number;
  hero_title_on_image: boolean;
  hero_fade_bottom: boolean;
  content_width: ContentWidth;
  background_color: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface GroupRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body_blocks: unknown;
  cover_image_path: string | null;
  contact_email: string | null;
  kind: GroupKind;
  status: GroupStatus;
  visibility: Visibility;
  hero_box: unknown;
  hero_overlay: unknown;
  hero_height: number;
  hero_title_on_image: boolean;
  hero_fade_bottom: boolean;
  content_width: ContentWidth;
  background_color: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityRow {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  lead: string;
  body_blocks: unknown;
  cover_image_path: string | null;
  images: unknown;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  group_slug: string | null;
  project_slug: string | null;
  visibility: Visibility;
  hero_box: unknown;
  hero_overlay: unknown;
  hero_height: number;
  hero_title_on_image: boolean;
  hero_fade_bottom: boolean;
  content_width: ContentWidth;
  background_color: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettingsRow {
  id: string;
  site_name: string;
  nav_title: string;
  logo_image_path: string | null;
  background_color: string | null;
  footer_blocks: unknown;
  updated_at: string;
}

export interface Database {
  energiskap_tjorn: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & { id: string; display_name: string };
        Update: Partial<ProfileRow>;
      };
      pages: {
        Row: PageRow;
        Insert: Partial<PageRow> & { slug: string; title: string };
        Update: Partial<PageRow>;
      };
      posts: {
        Row: PostRow;
        Insert: Partial<PostRow> & { author_id: string; body: string };
        Update: Partial<PostRow>;
      };
      projects: {
        Row: ProjectRow;
        Insert: Partial<ProjectRow> & { slug: string; title: string };
        Update: Partial<ProjectRow>;
      };
      groups: {
        Row: GroupRow;
        Insert: Partial<GroupRow> & { slug: string; title: string };
        Update: Partial<GroupRow>;
      };
      activities: {
        Row: ActivityRow;
        Insert: Partial<ActivityRow> & { title: string; starts_at: string };
        Update: Partial<ActivityRow>;
      };
      site_settings: {
        Row: SiteSettingsRow;
        Insert: Partial<SiteSettingsRow> & { id: string };
        Update: Partial<SiteSettingsRow>;
      };
    };
  };
}
