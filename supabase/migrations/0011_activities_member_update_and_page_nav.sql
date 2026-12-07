-- 0011: Två ändringar
--
-- 1) Aktiviteter: alla inloggade medlemmar kan redigera (kollektivt ansvar
--    för föreningens kalender).
-- 2) Säkerställ att `in_nav`-kolumnen finns på pages (den infördes i 0006)
--    och indexeras för snabb nav-lookup. (Idempotent — hoppar över om allt
--    redan finns.)

-- ─────────────────────────────────────────────────────────────────────
-- (1) Aktiviteter: utöka UPDATE-policyn
-- ─────────────────────────────────────────────────────────────────────

drop policy if exists activities_author_update on energiskap_tjorn.activities;

create policy activities_member_update on energiskap_tjorn.activities
  for update to authenticated
  using (true)
  with check (true);

-- DELETE-policyn lämnas oförändrad: fortfarande bara ägare eller admin
-- får ta bort aktiviteter helt.

-- ─────────────────────────────────────────────────────────────────────
-- (2) Säkerställ in_nav-kolumn + index på pages
-- ─────────────────────────────────────────────────────────────────────

alter table energiskap_tjorn.pages
  add column if not exists in_nav boolean not null default false;

alter table energiskap_tjorn.pages
  add column if not exists nav_order integer;

create index if not exists pages_in_nav_idx
  on energiskap_tjorn.pages (in_nav, nav_order)
  where in_nav = true;
