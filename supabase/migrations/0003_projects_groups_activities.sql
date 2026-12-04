-- 0003_projects_groups_activities.sql
-- Adds the three "world" tables for Energiskap Tjörn:
--   • projects   — initiatives and work in progress
--   • groups     — local energigemenskaper and other working groups
--   • activities — calendar entries (workshops, meetings, open days)
-- Each has its own slug for URL routing under /tjorn/<kind>/<slug>.

-- ─────────────────────────────────────────────────────────────────────────────
-- projects
-- ─────────────────────────────────────────────────────────────────────────────
create table energiskap_tjorn.projects (
  id               uuid primary key default gen_random_uuid(),
  slug             text unique not null,
  title            text not null,
  summary          text not null default '',
  body_blocks      jsonb not null default '[]'::jsonb,
  cover_image_path text,
  status           text not null default 'active'
                   check (status in ('planning','active','paused','done')),
  start_date       date,
  end_date         date,
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index projects_status_idx on energiskap_tjorn.projects (status);
create trigger projects_touch_updated_at
  before update on energiskap_tjorn.projects
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.projects enable row level security;

create policy projects_public_read on energiskap_tjorn.projects
  for select using (true);

create policy projects_editor_insert on energiskap_tjorn.projects
  for insert to authenticated
  with check (common.has_role('energiskap_tjorn', array['editor','admin']));

create policy projects_editor_update on energiskap_tjorn.projects
  for update to authenticated
  using (common.has_role('energiskap_tjorn', array['editor','admin']))
  with check (common.has_role('energiskap_tjorn', array['editor','admin']));

create policy projects_admin_delete on energiskap_tjorn.projects
  for delete to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']));

grant select on energiskap_tjorn.projects to anon;
grant select, insert, update, delete on energiskap_tjorn.projects to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- groups
-- ─────────────────────────────────────────────────────────────────────────────
create table energiskap_tjorn.groups (
  id               uuid primary key default gen_random_uuid(),
  slug             text unique not null,
  title            text not null,
  summary          text not null default '',
  body_blocks      jsonb not null default '[]'::jsonb,
  cover_image_path text,
  contact_email    text,
  kind             text not null default 'energigemenskap'
                   check (kind in ('energigemenskap','arbetsgrupp','natverk','annat')),
  status           text not null default 'proposed'
                   check (status in ('proposed','active','archived')),
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index groups_status_idx on energiskap_tjorn.groups (status);
create trigger groups_touch_updated_at
  before update on energiskap_tjorn.groups
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.groups enable row level security;

create policy groups_public_read on energiskap_tjorn.groups
  for select using (true);

-- Any signed-in member can propose a new group (status='proposed').
create policy groups_member_insert on energiskap_tjorn.groups
  for insert to authenticated
  with check (created_by = auth.uid() and status = 'proposed');

-- Creator can update their own proposal, admin can update anything.
create policy groups_creator_update on energiskap_tjorn.groups
  for update to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy groups_admin_update on energiskap_tjorn.groups
  for update to authenticated
  using (common.has_role('energiskap_tjorn', array['admin','editor']))
  with check (common.has_role('energiskap_tjorn', array['admin','editor']));

create policy groups_admin_delete on energiskap_tjorn.groups
  for delete to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']));

grant select on energiskap_tjorn.groups to anon;
grant select, insert, update, delete on energiskap_tjorn.groups to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- activities
-- ─────────────────────────────────────────────────────────────────────────────
create table energiskap_tjorn.activities (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique,
  title         text not null,
  description   text not null default '',
  starts_at     timestamptz not null,
  ends_at       timestamptz,
  location      text,
  group_slug    text references energiskap_tjorn.groups(slug) on delete set null,
  project_slug  text references energiskap_tjorn.projects(slug) on delete set null,
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index activities_starts_at_idx on energiskap_tjorn.activities (starts_at);
create trigger activities_touch_updated_at
  before update on energiskap_tjorn.activities
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.activities enable row level security;

create policy activities_public_read on energiskap_tjorn.activities
  for select using (true);

create policy activities_member_insert on energiskap_tjorn.activities
  for insert to authenticated
  with check (created_by = auth.uid());

create policy activities_author_update on energiskap_tjorn.activities
  for update to authenticated
  using (created_by = auth.uid() or common.has_role('energiskap_tjorn', array['editor','admin']))
  with check (created_by = auth.uid() or common.has_role('energiskap_tjorn', array['editor','admin']));

create policy activities_admin_delete on energiskap_tjorn.activities
  for delete to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']) or created_by = auth.uid());

grant select on energiskap_tjorn.activities to anon;
grant select, insert, update, delete on energiskap_tjorn.activities to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Seed a couple of starter rows so the empty-state is not the first impression.
-- ─────────────────────────────────────────────────────────────────────────────
insert into energiskap_tjorn.pages (slug, title, blocks) values
('projekt', 'Projekt', jsonb_build_array(
  jsonb_build_object('id','projekt-h1','type','heading','level',1,'text','Projekt'),
  jsonb_build_object('id','projekt-lead','type','paragraph','text','Här samlas pågående och planerade projekt inom Energiskap Tjörn. Klicka på ett projekt för att läsa mer.')
)),
('grupper', 'Grupper', jsonb_build_array(
  jsonb_build_object('id','grupper-h1','type','heading','level',1,'text','Grupper och energigemenskaper'),
  jsonb_build_object('id','grupper-lead','type','paragraph','text','Lokala energigemenskaper och arbetsgrupper på Tjörn. Vill du starta en egen? Scrolla ner till "Starta ny grupp".')
)),
('aktiviteter', 'Aktiviteter', jsonb_build_array(
  jsonb_build_object('id','akt-h1','type','heading','level',1,'text','Aktiviteter'),
  jsonb_build_object('id','akt-lead','type','paragraph','text','Studiecirklar, workshops, möten och öppna dagar. Allt som händer i Energiskap Tjörn.')
))
on conflict (slug) do nothing;
