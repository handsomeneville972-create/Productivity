-- 0006_functions_triggers.sql
-- updated_at triggers, product -> inventory mirroring, atomic stock decrement.

do $$
declare
  t text;
begin
  foreach t in array array[
    'categories','brands','products','inventory','collections','education_articles',
    'hardware_terms','discounts','site_settings','projects','services','portfolio_projects',
    'homepage_sections','web_design_enquiries','orders','quotations','admin_memberships'
  ] loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I', t, t);
    execute format('create trigger trg_%s_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

create or replace function public.sync_inventory_from_product()
returns trigger
language plpgsql
as $$
begin
  insert into public.inventory (id, sku, name, brand, category, price, original_price, stock, image, is_active)
  values (new.id, new.sku, new.name, new.brand, new.category, new.price, new.original_price, new.stock, new.image, true)
  on conflict (id) do update set
    sku = excluded.sku,
    name = excluded.name,
    brand = excluded.brand,
    category = excluded.category,
    price = excluded.price,
    original_price = excluded.original_price,
    stock = excluded.stock,
    image = excluded.image,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_sync_inventory on public.products;
create trigger trg_products_sync_inventory
after insert or update of sku, name, brand, category, price, original_price, stock, image
on public.products
for each row execute function public.sync_inventory_from_product();

create or replace function public.decrement_product_stock(p_product_id bigint, p_qty integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stock integer;
begin
  if p_qty is null or p_qty < 1 then
    return null;
  end if;
  update public.products
     set stock = stock - p_qty,
         updated_at = now()
   where id = p_product_id
     and stock >= p_qty
  returning stock into v_stock;
  if v_stock is null then
    return null;
  end if;
  return v_stock;
end;
$$;

revoke all on function public.decrement_product_stock(bigint, integer) from public;
grant execute on function public.decrement_product_stock(bigint, integer) to service_role;

-- Backfill the inventory mirror for any products that already exist.
insert into public.inventory (id, sku, name, brand, category, price, original_price, stock, image, is_active)
select id, sku, name, brand, category, price, original_price, stock, image, true
  from public.products
on conflict (id) do update set
  sku = excluded.sku,
  name = excluded.name,
  brand = excluded.brand,
  category = excluded.category,
  price = excluded.price,
  original_price = excluded.original_price,
  stock = excluded.stock,
  image = excluded.image,
  updated_at = now();
