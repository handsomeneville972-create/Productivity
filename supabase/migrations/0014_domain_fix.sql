-- 0014_domain_fix.sql
-- The live domain is scorptec.shop. Point the stored site settings at it.
-- Safe to re-run.

update public.site_settings
set value = '{"email":"info@scorptec.shop"}'::jsonb, updated_at = now()
where key = 'support_email';

insert into public.site_settings (key, value) values
  ('site_url', '{"url":"https://www.scorptec.shop"}'::jsonb)
on conflict (key) do update set value = excluded.value, updated_at = now();
