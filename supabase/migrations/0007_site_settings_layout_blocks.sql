-- 0007_site_settings_layout_blocks.sql
-- Lägger till:
--   • site_settings — en singleton-rad med sajtgemensamma inställningar
--     (namn, nav-titel, logga, bakgrundsfärg, footer-blocks)
--   • content_width + background_color per sido­typ
--   • images jsonb på activities för "utvalda bilder"
--   • inga nya kolumner för block-typerna documents/instagram — de lagras
--     i befintliga blocks/body_blocks jsonb.

create table if not exists energiskap_tjorn.site_settings (
  id              text primary key default 'main',
  site_name       text not null default 'Energiskap Tjörn',
  nav_title       text not null default 'Energiskap Tjörn',
  logo_image_path text,
  background_color text,
  footer_blocks   jsonb not null default '[]'::jsonb,
  updated_at      timestamptz not null default now()
);

insert into energiskap_tjorn.site_settings (id, footer_blocks)
values (
  'main',
  jsonb_build_array(
    jsonb_build_object('id','f-h','type','heading','level',3,'text','Energiskap Tjörn'),
    jsonb_build_object('id','f-p','type','paragraph','text','En ideell förening på Tjörn som jobbar för demokratisk, lokal och ekologiskt hållbar energi.'),
    jsonb_build_object('id','f-k','type','paragraph','text','Kontakt: info@energiskap.se')
  )
)
on conflict (id) do nothing;

create trigger site_settings_touch_updated_at
  before update on energiskap_tjorn.site_settings
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.site_settings enable row level security;

create policy site_settings_public_read on energiskap_tjorn.site_settings
  for select using (true);

create policy site_settings_admin_update on energiskap_tjorn.site_settings
  for update to authenticated
  using (common.has_role('energiskap_tjorn', array['editor','admin']))
  with check (common.has_role('energiskap_tjorn', array['editor','admin']));

grant select on energiskap_tjorn.site_settings to anon;
grant select, insert, update on energiskap_tjorn.site_settings to authenticated;

-- Layout-inställningar per sida
alter table energiskap_tjorn.pages
  add column if not exists content_width text not null default 'narrow'
       check (content_width in ('narrow','wide','full')),
  add column if not exists background_color text;

alter table energiskap_tjorn.projects
  add column if not exists content_width text not null default 'narrow'
       check (content_width in ('narrow','wide','full')),
  add column if not exists background_color text;

alter table energiskap_tjorn.groups
  add column if not exists content_width text not null default 'narrow'
       check (content_width in ('narrow','wide','full')),
  add column if not exists background_color text;

alter table energiskap_tjorn.activities
  add column if not exists content_width text not null default 'narrow'
       check (content_width in ('narrow','wide','full')),
  add column if not exists background_color text,
  add column if not exists images jsonb not null default '[]'::jsonb;
