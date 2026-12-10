-- 0009_seed_catalog.sql
-- Demo catalogue + content so every storefront page has data.
-- Safe to re-run: upserts keyed by slug / sku / unique key.

insert into public.categories (name, slug, description, sort_order, is_active) values
  ('Laptops', 'laptops', 'Business, student and creator laptops', 1, true),
  ('Desktops', 'desktops', 'Workstations, mini PCs and all-in-ones', 2, true),
  ('Printers', 'printers', 'Home and office printers', 3, true),
  ('Photocopiers', 'photocopiers', 'A3 multifunction copiers', 4, true),
  ('Components', 'components', 'Memory, storage and internal parts', 5, true),
  ('Accessories', 'accessories', 'Keyboards, mice and peripherals', 6, true),
  ('Networking', 'networking', 'Routers, switches and access points', 7, true)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  sort_order = excluded.sort_order, is_active = excluded.is_active;

insert into public.brands (name, slug, is_active) values
  ('HP','hp',true), ('Dell','dell',true), ('Lenovo','lenovo',true),
  ('Asus','asus',true), ('Acer','acer',true), ('Apple','apple',true),
  ('MSI','msi',true), ('Canon','canon',true), ('Epson','epson',true),
  ('TP-Link','tp-link',true), ('Samsung','samsung',true), ('Kingston','kingston',true),
  ('Logitech','logitech',true)
on conflict (slug) do update set name = excluded.name, is_active = excluded.is_active;

insert into public.products
  (name, brand, category, price, original_price, condition, condition_grade, condition_description,
   processor, ram, storage, graphics, availability, stock, sku, is_featured, image,
   rating, warranty_months, description)
values
  ('HP EliteBook 840 G8', 'HP', 'Laptops', 89999, 109999, 'Ex-UK', 'A', 'Fully tested ex-UK unit with minor cosmetic wear',
   'Intel Core i5', '16GB', '512GB SSD', 'Integrated', 'In Stock', 14, 'SCP-LAP-840G8', true,
   'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&q=80', 4.6, 12,
   'Reliable business ultrabook with 11th Gen Core i5, 16GB RAM and fast NVMe storage.'),
  ('Dell Latitude 7420', 'Dell', 'Laptops', 84999, 104999, 'Ex-UK', 'A', 'Certified refurbished business laptop',
   'Intel Core i7', '16GB', '512GB SSD', 'Integrated', 'In Stock', 9, 'SCP-LAP-7420', true,
   'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=600&q=80', 4.7, 12,
   'Premium 14-inch business laptop with vPro, long battery life and a vivid display.'),
  ('Lenovo ThinkPad T14 Gen 3', 'Lenovo', 'Laptops', 139999, 154999, 'Brand New', null, null,
   'AMD Ryzen 7', '16GB', '512GB SSD', 'Integrated', 'In Stock', 6, 'SCP-LAP-T14G3', true,
   'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&q=80', 4.8, 24,
   'Durable business workhorse with Ryzen 7 performance and legendary ThinkPad keyboard.'),
  ('Apple MacBook Air M2 13-inch', 'Apple', 'Laptops', 189999, 204999, 'Brand New', null, null,
   'Apple M2', '8GB', '256GB SSD', 'Apple Integrated', 'In Stock', 4, 'SCP-LAP-MBA-M2', true,
   'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80', 4.9, 12,
   'Silent, fanless and incredibly efficient. Perfect for creative and everyday work.'),
  ('HP ProDesk 400 G9 Desktop', 'HP', 'Desktops', 74999, 84999, 'Brand New', null, null,
   'Intel Core i5', '8GB', '512GB SSD', 'Integrated', 'In Stock', 11, 'SCP-DSK-400G9', false,
   'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600&q=80', 4.4, 12,
   'Compact office desktop with 12th Gen Core i5 and room for expansion.'),
  ('Epson EcoTank L3250 Printer', 'Epson', 'Printers', 32999, null, 'Brand New', null, null,
   'Inkjet', '', 'A4', 'Colour', 'In Stock', 18, 'SCP-PRN-L3250', false,
   'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600&q=80', 4.3, 12,
   'Refillable ink tank printer with print, scan and copy. Very low running cost.'),
  ('Canon imageRUNNER 2630i Photocopier', 'Canon', 'Photocopiers', 289999, 319999, 'Brand New', null, null,
   'Laser', '', 'A3', 'Mono', 'Limited Stock', 3, 'SCP-COP-2630I', false,
   'https://images.unsplash.com/photo-1562408590-e32931084e23?w=600&q=80', 4.5, 12,
   'A3 monochrome multifunction copier for busy offices. Print, scan, copy and fax.'),
  ('TP-Link Archer AX55 Wi-Fi 6 Router', 'TP-Link', 'Networking', 14999, 17999, 'Brand New', null, null,
   'Wi-Fi 6', '', 'Dual Band', 'AX3000', 'In Stock', 25, 'SCP-NET-AX55', true,
   'https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=600&q=80', 4.6, 12,
   'Fast Wi-Fi 6 router with OFDMA and MU-MIMO for smooth home and office networks.'),
  ('Kingston Fury 16GB DDR5 RAM', 'Kingston', 'Components', 11999, 13999, 'Brand New', null, null,
   'DDR5', '16GB', '5600MT/s', '', 'In Stock', 30, 'SCP-COM-DDR5-16', false,
   'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600&q=80', 4.7, 12,
   'High-performance DDR5 memory module for modern desktops and laptops.'),
  ('Logitech MK540 Wireless Combo', 'Logitech', 'Accessories', 8999, null, 'Brand New', null, null,
   'Wireless', '', 'Keyboard + Mouse', '', 'In Stock', 22, 'SCP-ACC-MK540', false,
   'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80', 4.4, 12,
   'Comfortable wireless keyboard and mouse set with long battery life.')
on conflict (sku) do update set
  name = excluded.name, brand = excluded.brand, category = excluded.category,
  price = excluded.price, original_price = excluded.original_price,
  condition = excluded.condition, availability = excluded.availability,
  stock = excluded.stock, is_featured = excluded.is_featured,
  image = excluded.image, rating = excluded.rating,
  warranty_months = excluded.warranty_months, description = excluded.description,
  updated_at = now();

insert into public.projects (title, category, description, image, client, completed_at, tags) values
  ('Westlands Law Firm Network Refresh', 'Networking', 'Design and rollout of a secure Wi-Fi 6 network across three floors.',
   'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&q=80', 'Private client', '2025-08-01', '["Networking","Wi-Fi 6"]'::jsonb),
  ('NGO Laptop Deployment', 'Procurement', 'Supplied and configured 40 business laptops with asset tagging and warranty registration.',
   'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80', 'Regional NGO', '2025-06-15', '["Bulk","Laptops"]'::jsonb),
  ('Retail POS Workstation Rollout', 'Infrastructure', 'Sturdy desktops and printers installed across four retail branches.',
   'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600&q=80', 'Retail group', '2025-03-20', '["Desktops","POS"]'::jsonb),
  ('School Computer Lab Setup', 'Education', 'Complete lab with 25 desktops, networking and a managed print solution.',
   'https://images.unsplash.com/photo-1562408590-e32931084e23?w=600&q=80', 'Private school', '2024-12-10', '["Education","Networking"]'::jsonb)
on conflict do nothing;

insert into public.education_articles (title, category, excerpt, content, image, read_time, is_published) values
  ('SSD vs HDD: Which should you buy in 2026?', 'Storage', 'NVMe SSDs are 10x faster. When HDD still makes sense.',
   'Solid state drives have no moving parts and deliver dramatically faster boot times and file access. HDDs remain useful for bulk archival storage where capacity per shilling matters most.',
   'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600&q=80', '4 min', true),
  ('How much RAM do you really need?', 'Memory', '8GB vs 16GB vs 32GB - real workloads compared.',
   'For browsing and documents 8GB is workable. Multitasking, virtual machines and creative work benefit from 16GB or more. Choose 32GB if you run heavy development or video workloads.',
   'https://images.unsplash.com/photo-1555617117-2412cc290af6?w=600&q=80', '3 min', true),
  ('Integrated vs RTX Graphics explained', 'Graphics', 'Battery vs performance - pick with confidence.',
   'Integrated graphics are efficient and fine for office work. Dedicated NVIDIA or AMD graphics deliver much higher performance for gaming, 3D and video rendering, at the cost of battery life.',
   'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=600&q=80', '5 min', true),
  ('Refurbished vs New: warranty myths', 'Buying Guide', 'What refurbished really means at SCORPTEC.',
   'A refurbished laptop is professionally tested, cleaned and graded. It costs less than new while still carrying a clear warranty. Ask for the grade and battery health before buying.',
   'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600&q=80', '3 min', true),
  ('CPU Guide: i5 vs i7 vs Ryzen 7', 'Processor', 'Cores, threads and real battery life.',
   'More cores help with multitasking and creative apps, while single-core speed matters for everyday responsiveness. Match the processor to your actual workload rather than the badge.',
   'https://images.unsplash.com/photo-1555617117-2412cc290af6?w=600&q=80', '4 min', true),
  ('Warranty and returns: what is covered', 'Support', 'Understand your SCORPTEC warranty end-to-end.',
   'Warranty covers manufacturing defects for the stated period. Accidental damage, liquid damage and unauthorised repairs are excluded. Keep your receipt and tracking reference.',
   'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&q=80', '2 min', true)
on conflict do nothing;

insert into public.hardware_terms (term, full_meaning, explanation, component, related_terms, related_guide, is_active) values
  ('SSD', 'Solid State Drive', 'Storage with no moving parts, much faster than a hard disk.', 'Storage', 'NVMe, HDD, SATA', 'SSD vs HDD', true),
  ('NVMe', 'Non-Volatile Memory Express', 'A fast protocol for SSDs connected directly to the PCIe bus.', 'Storage', 'SSD, PCIe, M.2', 'SSD vs HDD', true),
  ('HDD', 'Hard Disk Drive', 'Mechanical storage using spinning platters. Cheap per terabyte.', 'Storage', 'SSD, RPM', 'SSD vs HDD', true),
  ('RAM', 'Random Access Memory', 'Short-term working memory used by running applications.', 'Memory', 'DDR4, DDR5, SO-DIMM', 'How much RAM', true),
  ('DDR5', 'Double Data Rate 5', 'The latest generation of desktop and laptop memory.', 'Memory', 'RAM, DDR4', 'How much RAM', true),
  ('VRAM', 'Video Random Access Memory', 'Dedicated memory on a graphics card, used for textures and 3D data.', 'Graphics', 'GPU, RTX, Radeon', 'Integrated vs RTX', true),
  ('GPU', 'Graphics Processing Unit', 'The chip that renders images and accelerates parallel workloads.', 'Graphics', 'VRAM, RTX, Integrated', 'Integrated vs RTX', true),
  ('CPU', 'Central Processing Unit', 'The main processor that runs the operating system and applications.', 'Processor', 'Core, Thread, Ryzen', 'CPU Guide', true),
  ('TDP', 'Thermal Design Power', 'The heat a processor or graphics card is designed to dissipate.', 'Processor', 'Cooling, Wattage', 'CPU Guide', true),
  ('M.2', 'M.2 Form Factor', 'A small slot standard used by NVMe SSDs and Wi-Fi cards.', 'Storage', 'NVMe, SSD, PCIe', 'SSD vs HDD', true),
  ('PCIe', 'Peripheral Component Interconnect Express', 'A high-speed expansion bus used by GPUs and NVMe drives.', 'Motherboard', 'NVMe, GPU, M.2', null, true),
  ('SO-DIMM', 'Small Outline Dual Inline Memory Module', 'The compact memory form factor used in laptops and mini PCs.', 'Memory', 'RAM, DDR5', 'How much RAM', true)
on conflict (term) do update set
  full_meaning = excluded.full_meaning, explanation = excluded.explanation,
  component = excluded.component, related_terms = excluded.related_terms,
  related_guide = excluded.related_guide, is_active = excluded.is_active;

insert into public.collections (name, slug, description, display_order, is_active) values
  ('Back to School', 'back-to-school', 'Reliable laptops and accessories for students.', 1, true),
  ('Business Ready', 'business-ready', 'Secure, supportable hardware for growing teams.', 2, true)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  display_order = excluded.display_order, is_active = excluded.is_active;

insert into public.collection_products (collection_id, product_id, display_order)
select c.id, p.id, row_number() over (order by p.price)
from public.collections c
join public.products p on p.sku in ('SCP-LAP-840G8','SCP-LAP-T14G3','SCP-ACC-MK540','SCP-LAP-MBA-M2')
where c.slug = 'back-to-school'
on conflict (collection_id, product_id) do nothing;

insert into public.collection_products (collection_id, product_id, display_order)
select c.id, p.id, row_number() over (order by p.price)
from public.collections c
join public.products p on p.sku in ('SCP-LAP-7420','SCP-DSK-400G9','SCP-PRN-L3250','SCP-NET-AX55','SCP-COP-2630I')
where c.slug = 'business-ready'
on conflict (collection_id, product_id) do nothing;

insert into public.site_settings (key, value) values
  ('store_name', '{"text":"SCORPTEC"}'::jsonb),
  ('currency', '{"code":"KES","symbol":"KSh"}'::jsonb),
  ('support_email', '{"email":"info@scorptec.co.ke"}'::jsonb),
  ('whatsapp_number', '{"number":"254712345678"}'::jsonb),
  ('delivery_fee', '{"nairobi":1500,"default":2000}'::jsonb),
  ('address', '{"text":"Westlands, Nairobi, Kenya"}'::jsonb)
on conflict (key) do update set value = excluded.value, updated_at = now();

insert into public.homepage_sections (key, title, subtitle, content, is_active, sort_order) values
  ('marketplace', 'Shop Computers & Technology', 'Reliable hardware from trusted brands', '{}'::jsonb, true, 1),
  ('partners', 'Trusted Brands', 'We stock genuine products', '{}'::jsonb, true, 2),
  ('web_design', 'Your business deserves a better digital presence.', 'Websites that connect you with customers', '{}'::jsonb, true, 3),
  ('portfolio', 'Portfolio Design', 'Stand out with a professional portfolio', '{}'::jsonb, true, 4),
  ('it_services', 'IT Services', 'Support, networking and procurement', '{}'::jsonb, true, 5),
  ('our_work', 'Our Work & Accomplishments', 'Recent projects delivered', '{}'::jsonb, true, 6)
on conflict (key) do update set
  title = excluded.title, subtitle = excluded.subtitle,
  content = excluded.content, is_active = excluded.is_active,
  sort_order = excluded.sort_order;

insert into public.services (slug, name, description, icon, is_active, sort_order) values
  ('bulk-procurement', 'Bulk Procurement', 'Volume hardware supply with LPO support and invoicing.', 'package', true, 1),
  ('networking', 'Networking', 'Wi-Fi, structured cabling, switches and firewalls.', 'wifi', true, 2),
  ('managed-support', 'Managed IT Support', 'Proactive support and maintenance for your team.', 'headset', true, 3),
  ('repairs', 'Repairs & Upgrades', 'Diagnostics, repairs and performance upgrades.', 'wrench', true, 4),
  ('web-design', 'Web Design', 'Modern, fast websites built around your business.', 'globe', true, 5),
  ('data-recovery', 'Data Recovery', 'Recover important files from failing drives.', 'database', true, 6)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description,
  icon = excluded.icon, is_active = excluded.is_active, sort_order = excluded.sort_order;

insert into public.partners (name, website_url, is_active, sort_order) values
  ('HP', 'https://www.hp.com', true, 1), ('Dell', 'https://www.dell.com', true, 2),
  ('Lenovo', 'https://www.lenovo.com', true, 3), ('Apple', 'https://www.apple.com', true, 4),
  ('Canon', 'https://www.canon.com', true, 5), ('Epson', 'https://www.epson.com', true, 6)
on conflict do nothing;

insert into public.testimonials (name, company, quote, rating, is_active) values
  ('Amina K.', 'Nairobi', 'Fast delivery and the laptop was exactly as described.', 5, true),
  ('Peter M.', 'Nakuru', 'Great support with our office network setup.', 5, true),
  ('Grace W.', 'Mombasa', 'The bulk quotation process was simple and transparent.', 4, true)
on conflict do nothing;

insert into public.social_links (platform, url, is_active, sort_order) values
  ('WhatsApp', 'https://wa.me/254712345678', true, 1),
  ('Instagram', 'https://instagram.com/scorptec', true, 2),
  ('LinkedIn', 'https://linkedin.com/company/scorptec', true, 3)
on conflict do nothing;

insert into public.portfolio_projects (slug, title, category, description, client, completed_at, cover_image, is_featured) values
  ('law-firm-network', 'Law Firm Network Refresh', 'Networking', 'Secure Wi-Fi 6 across three floors.', 'Private client', '2025', 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&q=80', true),
  ('ngo-laptop-deployment', 'NGO Laptop Deployment', 'Procurement', 'Forty configured laptops delivered and tagged.', 'Regional NGO', '2025', 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80', true),
  ('school-computer-lab', 'School Computer Lab', 'Education', 'Twenty-five seat lab with networking and printing.', 'Private school', '2024', 'https://images.unsplash.com/photo-1562408590-e32931084e23?w=800&q=80', false)
on conflict (slug) do update set
  title = excluded.title, category = excluded.category,
  description = excluded.description, client = excluded.client,
  completed_at = excluded.completed_at, cover_image = excluded.cover_image,
  is_featured = excluded.is_featured;

insert into public.portfolio_images (project_id, image_path, alt, sort_order)
select p.id, p.cover_image, p.title, 0
from public.portfolio_projects p
where p.cover_image is not null
on conflict do nothing;

insert into public.discounts (code, name, type, value, is_active) values
  ('WELCOME5', 'Welcome 5 percent off', 'percentage', 5, true)
on conflict (code) do update set name = excluded.name, value = excluded.value, is_active = excluded.is_active;
