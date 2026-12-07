-- 0010: Table for saved Beredskapsanalys-analyses
-- Anyone can create and view by slug; updates require the edit_token (checked by API code).

create table if not exists energiskap_tjorn.analyser (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  state       jsonb not null,
  edit_token  text not null,
  owner_id    uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists analyser_slug_idx       on energiskap_tjorn.analyser (slug);
create index if not exists analyser_owner_idx      on energiskap_tjorn.analyser (owner_id) where owner_id is not null;
create index if not exists analyser_updated_at_idx on energiskap_tjorn.analyser (updated_at desc);

alter table energiskap_tjorn.analyser enable row level security;

-- Public can read by slug (needed for shared links)
drop policy if exists "analyser_select_public" on energiskap_tjorn.analyser;
create policy "analyser_select_public" on energiskap_tjorn.analyser
  for select to anon, authenticated using (true);

-- Public can insert (anyone can save an analysis)
drop policy if exists "analyser_insert_public" on energiskap_tjorn.analyser;
create policy "analyser_insert_public" on energiskap_tjorn.analyser
  for insert to anon, authenticated with check (true);

-- UPDATE and DELETE intentionally lack RLS policies:
-- these go through the server-side API route which uses the service role
-- key and validates edit_token before mutating.

grant usage on schema energiskap_tjorn to anon, authenticated, service_role;
grant select, insert on energiskap_tjorn.analyser to anon, authenticated;
grant select, insert, update, delete on energiskap_tjorn.analyser to service_role;
