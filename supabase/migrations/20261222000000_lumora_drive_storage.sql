-- Lumora: bytes dos arquivos da Mesa de estudos.
-- Caminho é "<user_id>/<file_id>"; as policies amarram o primeiro segmento ao dono.
insert into storage.buckets (id, name, public)
values ('lumora-drive', 'lumora-drive', false)
on conflict (id) do nothing;

drop policy if exists "drive own read"   on storage.objects;
drop policy if exists "drive own insert" on storage.objects;
drop policy if exists "drive own update" on storage.objects;
drop policy if exists "drive own delete" on storage.objects;

create policy "drive own read" on storage.objects
  for select using (
    bucket_id = 'lumora-drive'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "drive own insert" on storage.objects
  for insert with check (
    bucket_id = 'lumora-drive'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "drive own update" on storage.objects
  for update using (
    bucket_id = 'lumora-drive'
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'lumora-drive'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "drive own delete" on storage.objects
  for delete using (
    bucket_id = 'lumora-drive'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
