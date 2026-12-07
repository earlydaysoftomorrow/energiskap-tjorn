-- 0012: Inlägg (posts) får utökat innehåll
--   - cover_image_path: utvald bild (hero/cover)
--   - images: jsonb-lista av extra bilder (samma form som activities.images)
--   - Samtidigt säkerställer vi index på published_at för sorteringssnabbhet.
--   - RLS utökas så alla inloggade medlemmar kan redigera inlägg
--     (samma princip som för aktiviteter i 0011).
--
-- image_path finns redan (används inte idag) men lämnas orörd för bakåtkompat.

alter table energiskap_tjorn.posts
  add column if not exists cover_image_path text;

alter table energiskap_tjorn.posts
  add column if not exists images jsonb not null default '[]'::jsonb;

create index if not exists posts_published_at_desc_idx
  on energiskap_tjorn.posts (published_at desc);

-- ─────────────────────────────────────────────────────────────────────
-- RLS: alla inloggade kan uppdatera inlägg (kollektiv redaktion)
-- ─────────────────────────────────────────────────────────────────────

drop policy if exists posts_author_update on energiskap_tjorn.posts;
drop policy if exists posts_admin_update on energiskap_tjorn.posts;

create policy posts_member_update on energiskap_tjorn.posts
  for update to authenticated
  using (true)
  with check (true);

-- DELETE-policyn lämnas oförändrad: fortfarande bara författare eller admin.
