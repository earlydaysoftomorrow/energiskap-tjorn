-- 0009_forms_and_typography.sql
-- Lägger till:
--   • typografi + färgval på site_settings (textfärger och storlekar)
--   • forms-tabellen (återanvändbara formulärdefinitioner)
--   • form_submissions-tabellen (inkomna anmälningar)

-- ─── Site settings-tillägg ──────────────────────────────────────────────────
alter table energiskap_tjorn.site_settings
  add column if not exists body_text_color text,
  add column if not exists footer_text_color text,
  add column if not exists body_text_size int not null default 16
       check (body_text_size between 12 and 22),
  add column if not exists heading_size_scale numeric not null default 1.0
       check (heading_size_scale between 0.7 and 1.5);

-- ─── Forms ──────────────────────────────────────────────────────────────────
create table energiskap_tjorn.forms (
  id                 uuid primary key default gen_random_uuid(),
  slug               text unique not null,
  title              text not null,
  description        text not null default '',
  fields             jsonb not null default '[]'::jsonb,
  notification_email text,
  reply_subject      text,
  reply_body         text,
  success_message    text not null default 'Tack för din anmälan!',
  created_by         uuid references auth.users(id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create trigger forms_touch_updated_at
  before update on energiskap_tjorn.forms
  for each row execute function common.touch_updated_at();

alter table energiskap_tjorn.forms enable row level security;

-- Publik läsning av formulär-definitioner (så de kan renderas av vanlig besökare)
create policy forms_public_read on energiskap_tjorn.forms
  for select using (true);

create policy forms_editor_insert on energiskap_tjorn.forms
  for insert to authenticated
  with check (common.has_role('energiskap_tjorn', array['editor','admin']));

create policy forms_editor_update on energiskap_tjorn.forms
  for update to authenticated
  using (common.has_role('energiskap_tjorn', array['editor','admin']))
  with check (common.has_role('energiskap_tjorn', array['editor','admin']));

create policy forms_admin_delete on energiskap_tjorn.forms
  for delete to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']));

grant select on energiskap_tjorn.forms to anon;
grant select, insert, update, delete on energiskap_tjorn.forms to authenticated;

-- ─── Form submissions ───────────────────────────────────────────────────────
create table energiskap_tjorn.form_submissions (
  id              uuid primary key default gen_random_uuid(),
  form_id         uuid not null references energiskap_tjorn.forms(id) on delete cascade,
  data            jsonb not null default '{}'::jsonb,
  submitter_email text,
  submitter_name  text,
  submitted_at    timestamptz not null default now(),
  notified_at     timestamptz,
  ip_address      text
);

create index form_submissions_form_idx on energiskap_tjorn.form_submissions (form_id, submitted_at desc);

alter table energiskap_tjorn.form_submissions enable row level security;

-- Vem som helst får SKICKA in en anmälan
create policy fs_public_insert on energiskap_tjorn.form_submissions
  for insert to anon, authenticated
  with check (true);

-- Bara editor/admin får läsa inkomna anmälningar
create policy fs_editor_read on energiskap_tjorn.form_submissions
  for select to authenticated
  using (common.has_role('energiskap_tjorn', array['editor','admin']));

create policy fs_admin_delete on energiskap_tjorn.form_submissions
  for delete to authenticated
  using (common.has_role('energiskap_tjorn', array['admin']));

grant insert on energiskap_tjorn.form_submissions to anon, authenticated;
grant select, delete on energiskap_tjorn.form_submissions to authenticated;
