-- 0007_rls_policies.sql
-- RLS is enabled everywhere. Public reads are limited to storefront content.
-- All writes go through the serverless API using the service role, which
-- verifies the admin session + permission before mutating.

-- Catalog / public read
alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.collections enable row level security;
alter table public.collection_products enable row level security;
alter table public.education_articles enable row level security;
alter table public.hardware_terms enable row level security;
alter table public.discounts enable row level security;
alter table public.site_settings enable row level security;
alter table public.projects enable row level security;
alter table public.services enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.portfolio_images enable row level security;
alter table public.partners enable row level security;
alter table public.testimonials enable row level security;
alter table public.social_links enable row level security;
alter table public.homepage_sections enable row level security;

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon, authenticated using (true);

drop policy if exists inventory_public_read on public.inventory;
create policy inventory_public_read on public.inventory for select to anon, authenticated using (true);

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories for select to anon, authenticated using (true);

drop policy if exists brands_public_read on public.brands;
create policy brands_public_read on public.brands for select to anon, authenticated using (true);

drop policy if exists collections_public_read on public.collections;
create policy collections_public_read on public.collections for select to anon, authenticated using (true);

drop policy if exists collection_products_public_read on public.collection_products;
create policy collection_products_public_read on public.collection_products for select to anon, authenticated using (true);

drop policy if exists education_articles_public_read on public.education_articles;
create policy education_articles_public_read on public.education_articles for select to anon, authenticated using (true);

drop policy if exists hardware_terms_public_read on public.hardware_terms;
create policy hardware_terms_public_read on public.hardware_terms for select to anon, authenticated using (true);

drop policy if exists discounts_public_read on public.discounts;
create policy discounts_public_read on public.discounts for select to anon, authenticated using (true);

drop policy if exists site_settings_public_read on public.site_settings;
create policy site_settings_public_read on public.site_settings for select to anon, authenticated using (true);

drop policy if exists projects_public_read on public.projects;
create policy projects_public_read on public.projects for select to anon, authenticated using (true);

drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services for select to anon, authenticated using (true);

drop policy if exists portfolio_projects_public_read on public.portfolio_projects;
create policy portfolio_projects_public_read on public.portfolio_projects for select to anon, authenticated using (true);

drop policy if exists portfolio_images_public_read on public.portfolio_images;
create policy portfolio_images_public_read on public.portfolio_images for select to anon, authenticated using (true);

drop policy if exists partners_public_read on public.partners;
create policy partners_public_read on public.partners for select to anon, authenticated using (true);

drop policy if exists testimonials_public_read on public.testimonials;
create policy testimonials_public_read on public.testimonials for select to anon, authenticated using (true);

drop policy if exists social_links_public_read on public.social_links;
create policy social_links_public_read on public.social_links for select to anon, authenticated using (true);

drop policy if exists homepage_sections_public_read on public.homepage_sections;
create policy homepage_sections_public_read on public.homepage_sections for select to anon, authenticated using (true);

-- Private commerce data: readable by signed-in staff only (API uses service role).
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.delivery_records enable row level security;
alter table public.stock_reservations enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.quotation_activity_logs enable row level security;
alter table public.enquiries enable row level security;
alter table public.web_design_enquiries enable row level security;
alter table public.inventory_movements enable row level security;

drop policy if exists orders_staff_read on public.orders;
create policy orders_staff_read on public.orders for select to authenticated using (true);

drop policy if exists order_items_staff_read on public.order_items;
create policy order_items_staff_read on public.order_items for select to authenticated using (true);

drop policy if exists payments_staff_read on public.payments;
create policy payments_staff_read on public.payments for select to authenticated using (true);

drop policy if exists delivery_records_staff_read on public.delivery_records;
create policy delivery_records_staff_read on public.delivery_records for select to authenticated using (true);

drop policy if exists stock_reservations_staff_read on public.stock_reservations;
create policy stock_reservations_staff_read on public.stock_reservations for select to authenticated using (true);

drop policy if exists quotations_staff_read on public.quotations;
create policy quotations_staff_read on public.quotations for select to authenticated using (true);

drop policy if exists quotation_items_staff_read on public.quotation_items;
create policy quotation_items_staff_read on public.quotation_items for select to authenticated using (true);

drop policy if exists quotation_activity_logs_staff_read on public.quotation_activity_logs;
create policy quotation_activity_logs_staff_read on public.quotation_activity_logs for select to authenticated using (true);

drop policy if exists enquiries_staff_read on public.enquiries;
create policy enquiries_staff_read on public.enquiries for select to authenticated using (true);

drop policy if exists inventory_movements_staff_read on public.inventory_movements;
create policy inventory_movements_staff_read on public.inventory_movements for select to authenticated using (true);

-- Admin data
alter table public.admin_roles enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.admin_role_permissions enable row level security;
alter table public.admin_memberships enable row level security;
alter table public.admin_invitations enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.admin_activity_logs enable row level security;

drop policy if exists admin_roles_read on public.admin_roles;
create policy admin_roles_read on public.admin_roles for select to authenticated using (true);

drop policy if exists admin_permissions_read on public.admin_permissions;
create policy admin_permissions_read on public.admin_permissions for select to authenticated using (true);

drop policy if exists admin_role_permissions_read on public.admin_role_permissions;
create policy admin_role_permissions_read on public.admin_role_permissions for select to authenticated using (true);

drop policy if exists admin_memberships_self_read on public.admin_memberships;
create policy admin_memberships_self_read on public.admin_memberships for select to authenticated using (auth.uid() = user_id);

-- admin_invitations, admin_audit_logs, admin_activity_logs intentionally have
-- no policies: only the service role can read or write them.
