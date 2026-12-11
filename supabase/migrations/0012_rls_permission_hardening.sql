-- 0012_rls_permission_hardening.sql
--
-- Defence in depth for the admin-only tables.
--
-- The API always goes through the service-role client (`server/lib/db-client.js`)
-- and enforces RBAC in `server/lib/auth.js`. The previous RLS policies on the
-- staff tables granted SELECT to *any* authenticated user, so a signed-in admin
-- without `orders:read` could still read every order by calling PostgREST
-- directly. These helpers make RLS follow the same membership/permission model.

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.admin_memberships m
    where m.user_id = auth.uid()
      and m.is_suspended = false
  );
$$;

create or replace function public.has_admin_permission(perm text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.admin_memberships m
    where m.user_id = auth.uid()
      and m.is_suspended = false
      and (
        m.is_owner
        or (jsonb_typeof(m.custom_permissions) = 'array' and m.custom_permissions ? perm)
        or exists (
          select 1
          from public.admin_role_permissions rp
          join public.admin_permissions p on p.id = rp.permission_id
          where rp.role_id = m.role_id
            and p.key = perm
        )
      )
  );
$$;

revoke all on function public.is_active_admin() from anon;
revoke all on function public.has_admin_permission(text) from anon;

-- Staff-only tables: scope each read to the permission the API enforces.
drop policy if exists orders_staff_read on public.orders;
create policy orders_staff_read on public.orders for select to authenticated
  using (public.has_admin_permission('orders:read'));

drop policy if exists order_items_staff_read on public.order_items;
create policy order_items_staff_read on public.order_items for select to authenticated
  using (public.has_admin_permission('orders:read'));

drop policy if exists payments_staff_read on public.payments;
create policy payments_staff_read on public.payments for select to authenticated
  using (public.has_admin_permission('payments:read'));

drop policy if exists delivery_records_staff_read on public.delivery_records;
create policy delivery_records_staff_read on public.delivery_records for select to authenticated
  using (public.has_admin_permission('orders:read'));

drop policy if exists enquiries_staff_read on public.enquiries;
create policy enquiries_staff_read on public.enquiries for select to authenticated
  using (public.has_admin_permission('customers:read'));

drop policy if exists inventory_movements_staff_read on public.inventory_movements;
create policy inventory_movements_staff_read on public.inventory_movements for select to authenticated
  using (public.has_admin_permission('inventory:read'));

drop policy if exists stock_reservations_staff_read on public.stock_reservations;
create policy stock_reservations_staff_read on public.stock_reservations for select to authenticated
  using (public.has_admin_permission('inventory:read'));

drop policy if exists quotations_staff_read on public.quotations;
create policy quotations_staff_read on public.quotations for select to authenticated
  using (public.has_admin_permission('orders:read'));

drop policy if exists quotation_items_staff_read on public.quotation_items;
create policy quotation_items_staff_read on public.quotation_items for select to authenticated
  using (public.has_admin_permission('orders:read'));

drop policy if exists quotation_activity_logs_staff_read on public.quotation_activity_logs;
create policy quotation_activity_logs_staff_read on public.quotation_activity_logs for select to authenticated
  using (public.has_admin_permission('orders:read'));

-- RBAC catalogues: only active admins may enumerate roles and permissions.
drop policy if exists admin_roles_read on public.admin_roles;
create policy admin_roles_read on public.admin_roles for select to authenticated
  using (public.is_active_admin());

drop policy if exists admin_permissions_read on public.admin_permissions;
create policy admin_permissions_read on public.admin_permissions for select to authenticated
  using (public.is_active_admin());

drop policy if exists admin_role_permissions_read on public.admin_role_permissions;
create policy admin_role_permissions_read on public.admin_role_permissions for select to authenticated
  using (public.is_active_admin());
