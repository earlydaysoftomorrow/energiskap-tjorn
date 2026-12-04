-- 0002_init_energiskap_tjorn.sql
-- First project in the "kooperativen" instance. Everything lives in its own schema.
-- After running, go to Supabase › Settings › API › Exposed schemas and add:
--   public, common, energiskap_tjorn

create schema if not exists energiskap_tjorn;
grant usage on schema energiskap_tjorn to authenticated, anon;

-- ─────────────────────────────────────────────────────────────────────────────
-- profiles
-- ─────────────────────────────────────────────────────────────────────────────
create table energiskap_tjorn.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role        text not null default 'member'
              check (role in ('member','editor','admin')),
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_touch_updated_at
  before update on energiskap_tjorn.profiles
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.profiles enable row level security;

create policy profiles_public_read on energiskap_tjorn.profiles
  for select using (true);

create policy profiles_self_update on energiskap_tjorn.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from energiskap_tjorn.profiles where id = auth.uid()));

create policy profiles_admin_update on energiskap_tjorn.profiles
  for update to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']))
  with check (common.has_role('energiskap_tjorn', array['admin']));

-- Auto-create a profile row when someone signs up through Supabase Auth.
create or replace function energiskap_tjorn.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into energiskap_tjorn.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_energiskap_tjorn on auth.users;
create trigger on_auth_user_created_energiskap_tjorn
  after insert on auth.users
  for each row execute function energiskap_tjorn.handle_new_user();

grant select, insert, update on energiskap_tjorn.profiles to authenticated;
grant select on energiskap_tjorn.profiles to anon;

-- ─────────────────────────────────────────────────────────────────────────────
-- pages — inline-editable content (hem, om-foreningen, …)
-- ─────────────────────────────────────────────────────────────────────────────
create table energiskap_tjorn.pages (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  title           text not null,
  blocks          jsonb not null default '[]'::jsonb,
  hero_image_path text,
  updated_by      uuid references auth.users(id) on delete set null,
  updated_at      timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

create trigger pages_touch_updated_at
  before update on energiskap_tjorn.pages
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.pages enable row level security;

create policy pages_public_read on energiskap_tjorn.pages
  for select using (true);

create policy pages_editor_insert on energiskap_tjorn.pages
  for insert to authenticated
  with check (common.has_role('energiskap_tjorn', array['editor','admin']));

create policy pages_editor_update on energiskap_tjorn.pages
  for update to authenticated
  using (common.has_role('energiskap_tjorn', array['editor','admin']))
  with check (common.has_role('energiskap_tjorn', array['editor','admin']));

create policy pages_admin_delete on energiskap_tjorn.pages
  for delete to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']));

grant select on energiskap_tjorn.pages to anon;
grant select, insert, update, delete on energiskap_tjorn.pages to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- posts — the public feed (members post; anyone can read)
-- ─────────────────────────────────────────────────────────────────────────────
create table energiskap_tjorn.posts (
  id               uuid primary key default gen_random_uuid(),
  author_id        uuid not null references auth.users(id) on delete cascade,
  kind             text not null default 'post'
                   check (kind in ('post','activity','project_update','group_update')),
  title            text,
  body             text not null,
  image_path       text,
  group_slug       text,
  published_at     timestamptz not null default now(),
  activitypub_id   text unique,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index posts_published_at_idx on energiskap_tjorn.posts (published_at desc);
create index posts_kind_idx on energiskap_tjorn.posts (kind);

create trigger posts_touch_updated_at
  before update on energiskap_tjorn.posts
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.posts enable row level security;

create policy posts_public_read on energiskap_tjorn.posts
  for select using (true);

create policy posts_member_insert on energiskap_tjorn.posts
  for insert to authenticated
  with check (author_id = auth.uid());

create policy posts_author_update on energiskap_tjorn.posts
  for update to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create policy posts_admin_update on energiskap_tjorn.posts
  for update to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']))
  with check (common.has_role('energiskap_tjorn', array['admin']));

create policy posts_author_delete on energiskap_tjorn.posts
  for delete to authenticated
  using (author_id = auth.uid() or common.has_role('energiskap_tjorn', array['admin']));

grant select on energiskap_tjorn.posts to anon;
grant select, insert, update, delete on energiskap_tjorn.posts to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Seed initial pages so the inline-editor has something to edit on first load.
-- ─────────────────────────────────────────────────────────────────────────────
insert into energiskap_tjorn.pages (slug, title, blocks) values
('hem', 'Hem', jsonb_build_array(
  jsonb_build_object('id','hero-title','type','heading','level',1,'text','Energi vi gör tillsammans på Tjörn'),
  jsonb_build_object('id','hero-intro','type','paragraph','text','En förening för demokratisk, lokal och ekologiskt hållbar energi — kunskap, delning, beredskap och lokala energigemenskaper.')
)),
('om-foreningen', 'Om föreningen', jsonb_build_array(
  jsonb_build_object('id','om-h1','type','heading','level',1,'text','Om Energiskap Tjörn'),
  jsonb_build_object('id','om-lead','type','paragraph','text','Energiskap Tjörn är en ideell, partipolitiskt och religiöst obunden förening med säte i Tjörns kommun, Västra Götalands län.'),
  jsonb_build_object('id','om-h2-syfte','type','heading','level',2,'text','Vårt syfte'),
  jsonb_build_object('id','om-syfte','type','paragraph','text','Föreningens ändamål är att främja en demokratisk, socialt förankrad och ekologiskt hållbar energiförsörjning och energitrygghet — genom att stärka människors och lokalsamhällens kunskaper och möjligheter att gemensamt organisera, producera, dela, lagra och hushålla med energi.')
))
on conflict (slug) do nothing;
