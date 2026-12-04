-- 0004_storage.sql
-- Storage bucket for Energiskap Tjörn — hero bakgrunder, projektomslag,
-- gruppomslag, inlägg­bilder. Publik läs, auth skrivning.
--
-- Supabase Storage lagrar filer i storage.objects med bucket_id som nyckel.
-- Alla filer prefixas <kind>/<id>/... så RLS enkelt kan knyta policy till ett
-- område om det behövs senare.

insert into storage.buckets (id, name, public)
values ('energiskap-tjorn', 'energiskap-tjorn', true)
on conflict (id) do nothing;

-- Läs: alla.
drop policy if exists "et_public_read" on storage.objects;
create policy "et_public_read" on storage.objects
  for select
  using (bucket_id = 'energiskap-tjorn');

-- Skriv: inloggade (medlem räcker — stränga RLS på innehålls­tabellerna är
-- det som skyddar; en förskjuten bild utan en rad som pekar på den är ofarlig).
drop policy if exists "et_authenticated_upload" on storage.objects;
create policy "et_authenticated_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'energiskap-tjorn');

-- Uppdatera: ägaren eller admin.
drop policy if exists "et_owner_update" on storage.objects;
create policy "et_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'energiskap-tjorn'
    and (owner = auth.uid() or common.has_role('energiskap_tjorn', array['editor','admin']))
  )
  with check (bucket_id = 'energiskap-tjorn');

-- Radera: admin.
drop policy if exists "et_admin_delete" on storage.objects;
create policy "et_admin_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'energiskap-tjorn'
    and common.has_role('energiskap_tjorn', array['admin'])
  );
