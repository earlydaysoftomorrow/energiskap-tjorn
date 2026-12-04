// Auto-generated types land here via `npm run types:generate`.
// Minimal hand-written shape for the schema we author in 0002 — replace with
// generated output once the Supabase project exists.

export type Role = "member" | "editor" | "admin";

export type PostKind = "post" | "activity" | "project_update" | "group_update";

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
  blocks: unknown; // typed via lib/cms/blocks.ts at the boundary
  hero_image_path: string | null;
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
  group_slug: string | null;
  published_at: string;
  activitypub_id: string | null;
  created_at: string;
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
    };
  };
}
