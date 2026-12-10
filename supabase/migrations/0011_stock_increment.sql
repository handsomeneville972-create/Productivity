-- 0011_stock_increment.sql
-- Compensating function used when an order fails after stock was reserved.

create or replace function public.increment_product_stock(p_product_id bigint, p_qty integer)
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
     set stock = stock + p_qty,
         updated_at = now()
   where id = p_product_id
  returning stock into v_stock;
  return v_stock;
end;
$$;

revoke all on function public.increment_product_stock(bigint, integer) from public;
grant execute on function public.increment_product_stock(bigint, integer) to service_role;
