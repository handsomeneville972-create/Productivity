-- 0010_seed_admin_rbac.sql
-- Roles, the 22 permission keys the admin UI checks, and role mappings.

insert into public.admin_roles (id, name, description) values
  (1, 'Owner', 'Full control including owner transfer and security settings'),
  (2, 'Super Admin', 'All operational permissions except owner transfer'),
  (3, 'Inventory Manager', 'Products, inventory, categories, brands and discounts'),
  (4, 'Order Manager', 'Orders, fulfilment, customers and payments'),
  (5, 'Support Staff', 'Read-only support access to orders and customers')
on conflict (name) do update set description = excluded.description;

select setval(pg_get_serial_sequence('public.admin_roles', 'id'), greatest((select max(id) from public.admin_roles), 5), true);

insert into public.admin_permissions (key, category, description) values
  ('analytics:read', 'Analytics', 'View dashboard analytics and reports'),
  ('analytics:write', 'Analytics', 'Export and configure analytics'),
  ('products:read', 'Catalog', 'View products'),
  ('products:write', 'Catalog', 'Create, edit and delete products'),
  ('inventory:read', 'Inventory', 'View inventory and stock movements'),
  ('inventory:write', 'Inventory', 'Adjust stock and inventory records'),
  ('orders:read', 'Orders', 'View orders and fulfilment'),
  ('orders:write', 'Orders', 'Update order status and details'),
  ('customers:read', 'Customers', 'View customer records'),
  ('customers:write', 'Customers', 'Edit customer records'),
  ('payments:read', 'Payments', 'View payments and financial reports'),
  ('payments:write', 'Payments', 'Reconcile and refund payments'),
  ('discounts:read', 'Promotions', 'View discounts and promotions'),
  ('discounts:write', 'Promotions', 'Create and edit discounts'),
  ('categories:read', 'Catalog', 'View categories and brands'),
  ('categories:write', 'Catalog', 'Manage categories and brands'),
  ('staff:read', 'Staff', 'View staff and roles'),
  ('staff:write', 'Staff', 'Invite, suspend and revoke staff'),
  ('store:read', 'Store', 'View store settings'),
  ('store:write', 'Store', 'Edit store settings and content'),
  ('security:read', 'Security', 'View audit and security logs'),
  ('security:write', 'Security', 'Manage sessions and security settings')
on conflict (key) do update set
  category = excluded.category, description = excluded.description;

-- Owner: every permission
insert into public.admin_role_permissions (role_id, permission_id)
select r.id, p.id from public.admin_roles r cross join public.admin_permissions p
where r.name = 'Owner'
on conflict (role_id, permission_id) do nothing;

-- Super Admin: every permission (owner-only actions are blocked in API code)
insert into public.admin_role_permissions (role_id, permission_id)
select r.id, p.id from public.admin_roles r cross join public.admin_permissions p
where r.name = 'Super Admin'
on conflict (role_id, permission_id) do nothing;

-- Inventory Manager
insert into public.admin_role_permissions (role_id, permission_id)
select r.id, p.id from public.admin_roles r join public.admin_permissions p
  on p.key in ('products:read','products:write','inventory:read','inventory:write',
               'categories:read','categories:write','discounts:read','discounts:write',
               'analytics:read','store:read')
where r.name = 'Inventory Manager'
on conflict (role_id, permission_id) do nothing;

-- Order Manager
insert into public.admin_role_permissions (role_id, permission_id)
select r.id, p.id from public.admin_roles r join public.admin_permissions p
  on p.key in ('orders:read','orders:write','customers:read','customers:write',
               'payments:read','payments:write','analytics:read','discounts:read')
where r.name = 'Order Manager'
on conflict (role_id, permission_id) do nothing;

-- Support Staff
insert into public.admin_role_permissions (role_id, permission_id)
select r.id, p.id from public.admin_roles r join public.admin_permissions p
  on p.key in ('orders:read','customers:read','discounts:read','security:read')
where r.name = 'Support Staff'
on conflict (role_id, permission_id) do nothing;
