-- 0008_storage.sql
-- Public media buckets + private web design attachments.

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('scorptec-media', 'scorptec-media', true, 10485760),
  ('portfolio-images', 'portfolio-images', true, 10485760),
  ('web-design-attachments', 'web-design-attachments', false, 5242880)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit;

drop policy if exists scorptec_media_public_read on storage.objects;
create policy scorptec_media_public_read
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('scorptec-media', 'portfolio-images'));

drop policy if exists scorptec_media_staff_write on storage.objects;
create policy scorptec_media_staff_write
  on storage.objects for insert to authenticated
  with check (bucket_id in ('scorptec-media', 'portfolio-images'));

drop policy if exists scorptec_media_staff_update on storage.objects;
create policy scorptec_media_staff_update
  on storage.objects for update to authenticated
  using (bucket_id in ('scorptec-media', 'portfolio-images'));

drop policy if exists scorptec_media_staff_delete on storage.objects;
create policy scorptec_media_staff_delete
  on storage.objects for delete to authenticated
  using (bucket_id in ('scorptec-media', 'portfolio-images'));
