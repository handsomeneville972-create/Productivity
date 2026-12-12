-- Replace the placeholder WhatsApp number from the original seed with the real
-- store line. Keep this in sync with src/lib/contacts.ts (STORE_CONTACT).
update public.site_settings
set value = '{"number":"254721113717"}'::jsonb,
    updated_at = now()
where key = 'whatsapp_number';

update public.social_links
set url = 'https://wa.me/254721113717'
where platform = 'WhatsApp';

update public.social_links
set url = 'https://wa.me/254721113717'
where url = 'https://wa.me/254712345678';
