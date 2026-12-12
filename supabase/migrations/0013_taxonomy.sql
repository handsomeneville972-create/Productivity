-- 0013_taxonomy.sql
-- Two-level shop taxonomy: 8 top-level categories with subcategories.
-- A product can sit in more than one subcategory, so the link is a text[] of
-- subcategory names on the product row (e.g. a gaming headset can be in
-- "Speakers & Headsets" and in "Gaming Accessories").
-- Names and slugs match src/data/taxonomy.ts.
-- Safe to re-run: categories are upserted by slug, products by sku.

alter table public.categories add column if not exists parent_id bigint references public.categories(id) on delete cascade;
alter table public.products add column if not exists subcategories text[] not null default '{}';
create index if not exists categories_parent_idx on public.categories (parent_id);
create index if not exists products_subcategories_idx on public.products using gin (subcategories);

-- Drop the old flat category rows that this tree replaces.
delete from public.categories
where parent_id is null
  and slug in ('laptops','desktops','printers','photocopiers','components','accessories','networking');

insert into public.categories (name, slug, description, sort_order, is_active, parent_id) values
  ('Computers & Systems', 'computers-systems', 'Laptops, desktops, all-in-ones, workstations and mini PCs', 1, true, null),
  ('PC Components & Parts', 'pc-components', 'Processors, motherboards, memory, graphics, power and cooling', 2, true, null),
  ('Storage Devices', 'storage-devices', 'Internal and external drives, flash drives and memory cards', 3, true, null),
  ('Monitors & Peripherals', 'monitors-peripherals', 'Monitors, keyboards, mice, webcams, headsets and projectors', 4, true, null),
  ('Cables & Accessories', 'cables-accessories', 'Cables, hubs, docks, bags, stands, power protection and care', 5, true, null),
  ('Networking', 'networking', 'Routers, modems, switches, access points and cabling', 6, true, null),
  ('Printers & Office Equipment', 'printers-office', 'Printers, scanners, ink, toner and paper', 7, true, null),
  ('Software & Mobile Tech', 'software-mobile', 'Software, security, phones, tablets, power banks and gaming gear', 8, true, null)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  sort_order = excluded.sort_order, is_active = excluded.is_active, parent_id = null;

insert into public.categories (name, slug, description, sort_order, is_active, parent_id)
select v.name, v.slug, v.description, v.sort_order, true, p.id
from (values
  ('computers-systems', 'Laptops', 'computers-systems-laptops', 'Portable computers', 1),
  ('computers-systems', 'Desktop PCs', 'computers-systems-desktop-pcs', 'Tower and small form factor desktops', 2),
  ('computers-systems', 'All-in-One PCs', 'computers-systems-all-in-one-pcs', 'Screen and computer in one unit', 3),
  ('computers-systems', 'Workstations', 'computers-systems-workstations', 'High performance professional systems', 4),
  ('computers-systems', 'Mini-PCs', 'computers-systems-mini-pcs', 'Very small desktop computers', 5),

  ('pc-components', 'Processors (CPUs)', 'pc-components-processors', 'Intel and AMD processors', 1),
  ('pc-components', 'Motherboards', 'pc-components-motherboards', 'Boards for every socket', 2),
  ('pc-components', 'Memory (RAM)', 'pc-components-memory', 'DDR4 and DDR5 memory', 3),
  ('pc-components', 'Graphics Cards (GPUs)', 'pc-components-graphics-cards', 'NVIDIA and AMD graphics cards', 4),
  ('pc-components', 'Power Supplies (PSUs)', 'pc-components-power-supplies', 'Power supplies for every build', 5),
  ('pc-components', 'Computer Cases', 'pc-components-cases', 'Mid tower, full tower and small cases', 6),
  ('pc-components', 'Cooling & Fans', 'pc-components-cooling', 'Air and liquid cooling', 7),

  ('storage-devices', 'Internal SSDs & HDDs', 'storage-devices-internal', 'NVMe, SATA and hard disks', 1),
  ('storage-devices', 'External Hard Drives & SSDs', 'storage-devices-external', 'Portable storage', 2),
  ('storage-devices', 'USB Flash Drives', 'storage-devices-usb-flash', 'Flash drives and OTG drives', 3),
  ('storage-devices', 'Memory Cards', 'storage-devices-memory-cards', 'SD, microSD and CF cards', 4),

  ('monitors-peripherals', 'Monitors', 'monitors-peripherals-monitors', 'Office, gaming and 4K monitors', 1),
  ('monitors-peripherals', 'Keyboards & Mice', 'monitors-peripherals-keyboards-mice', 'Wired and wireless input', 2),
  ('monitors-peripherals', 'Webcams', 'monitors-peripherals-webcams', 'Cameras for meetings and streaming', 3),
  ('monitors-peripherals', 'Speakers & Headsets', 'monitors-peripherals-speakers-headsets', 'Audio for work and play', 4),
  ('monitors-peripherals', 'Projectors', 'monitors-peripherals-projectors', 'Projectors and screens', 5),

  ('cables-accessories', 'HDMI, DisplayPort & VGA Cables', 'cables-accessories-display', 'Video cables and adapters', 1),
  ('cables-accessories', 'USB Cables, Hubs & Docks', 'cables-accessories-usb', 'USB cables, hubs and docking stations', 2),
  ('cables-accessories', 'Laptop Bags & Sleeves', 'cables-accessories-bags', 'Bags, backpacks and sleeves', 3),
  ('cables-accessories', 'Laptop Stands & Cooling Pads', 'cables-accessories-stands', 'Stands and cooling pads', 4),
  ('cables-accessories', 'Power Protection (UPS & Surge Protectors)', 'cables-accessories-power', 'UPS units and surge protectors', 5),
  ('cables-accessories', 'Cleaning & Maintenance', 'cables-accessories-cleaning', 'Cleaning kits and tools', 6),

  ('networking', 'Wi-Fi Routers & Modems', 'networking-routers-modems', 'Home and office routers', 1),
  ('networking', 'Network Switches & Access Points', 'networking-switches', 'Switches and wireless access points', 2),
  ('networking', 'Ethernet Cables & Network Cards', 'networking-ethernet', 'Cables, cards and adapters', 3),

  ('printers-office', 'Printers & Scanners', 'printers-office-printers-scanners', 'Inkjet, laser, multifunction and scanners', 1),
  ('printers-office', 'Ink & Toner Cartridges', 'printers-office-ink-toner', 'Genuine and compatible supplies', 2),
  ('printers-office', 'Printing Paper & Office Supplies', 'printers-office-paper-supplies', 'Paper, labels and stationery', 3),

  ('software-mobile', 'Operating Systems & Office Software', 'software-mobile-os-office', 'Windows, Office and licences', 1),
  ('software-mobile', 'Antivirus & Security', 'software-mobile-antivirus', 'Security software for home and office', 2),
  ('software-mobile', 'Smartphones & Tablets', 'software-mobile-smartphones-tablets', 'Phones and tablets', 3),
  ('software-mobile', 'Power Banks & Phone Accessories', 'software-mobile-power-banks', 'Power banks, chargers and cases', 4),
  ('software-mobile', 'Gaming Accessories', 'software-mobile-gaming', 'Controllers, headsets, chairs and gear', 5)
) as v(group_slug, name, slug, description, sort_order)
join public.categories p on p.slug = v.group_slug
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  sort_order = excluded.sort_order, is_active = excluded.is_active,
  parent_id = excluded.parent_id;

-- Assign the demo products. A product can get more than one subcategory.
update public.products set subcategories = array['Laptops']
  where sku in ('SCP-LAP-840G8','SCP-LAP-7420','SCP-LAP-T14G3','SCP-LAP-MBA-M2');
update public.products set subcategories = array['Desktop PCs']
  where sku = 'SCP-DSK-400G9';
update public.products set subcategories = array['Printers & Scanners']
  where sku in ('SCP-PRN-L3250','SCP-COP-2630I');
update public.products set subcategories = array['Wi-Fi Routers & Modems']
  where sku = 'SCP-NET-AX55';
update public.products set subcategories = array['Memory (RAM)']
  where sku = 'SCP-COM-DDR5-16';
update public.products set subcategories = array['Keyboards & Mice']
  where sku = 'SCP-ACC-MK540';

-- Any product not assigned above keeps a sensible subcategory from the old flat text.
update public.products set subcategories = array[
  case category
    when 'Laptops' then 'Laptops'
    when 'Desktops' then 'Desktop PCs'
    when 'Printers' then 'Printers & Scanners'
    when 'Photocopiers' then 'Printers & Scanners'
    when 'Components' then 'Memory (RAM)'
    when 'Accessories' then 'Keyboards & Mice'
    when 'Networking' then 'Wi-Fi Routers & Modems'
  end
]
where coalesce(array_length(subcategories, 1), 0) = 0
  and category in ('Laptops','Desktops','Printers','Photocopiers','Components','Accessories','Networking');

-- Quick check: products per group and per subcategory.
-- select c.name, count(p.id) from public.categories c
--   left join public.products p on c.name = any(p.subcategories)
--   where c.parent_id is not null group by c.name order by count(p.id) desc;
