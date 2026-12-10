# Modules — Boundaries

Each module owns its UI, hooks, and types but shares `src/tokens` + `src/components/ui`.

- **storefront** — Compact header + search bar + category nav composition (order 1–3).
- **marketplace** — Filter sidebar/drawer, top bar (sort, view, counts), featured + all grid. Lives in `HomePage` today; will be extracted Phase 2.
- **catalogue** — `ProductCard`, `ProductDetail`, comparison, wishlist, finder, education centre.
- **checkout** — Cart drawer, guest form (delivery/collection), order creation.
- **payments** — Paystack KES (simulated now, verify webhook Phase 3).
- **inventory** — Live stock display, admin stock mutations (`PUT /api/products`).
- **quotations** — Bulk CTA, multi-product, PDF (`window.print`), email/WhatsApp.
- **business-services** — Web Design + SEO, Portfolio Design sections.
- **portfolio** — `projects` (Our Work) grid.
- **administration** — `/admin` (products, projects, quotations, orders, enquiries) + Supabase Auth.
- **shared** — Cross-module hooks (useLocal, formatKES).
- **database** — Supabase table contracts (see below).

No module may reorder homepage sections 1–10.

## Database Contracts (Supabase)

- `products` — id, name, brand, category, price, original_price, condition, processor, ram, storage, graphics, availability, stock, is_featured, image, rating, warranty_months, description
- `projects` — id, title, category, description, image, client, completed_at, tags
- `quotations` — id, customer_name, email, phone, company, items (jsonb), total, delivery_method, status, created_at, notes
- `orders` — id, customer_name, email, phone, items (jsonb), total, delivery_method, address, payment_method, payment_status, status, tracking_code, created_at
- `enquiries` — id, type, name, email, phone, message, created_at, status
- `education_articles` — id, title, category, excerpt, content, image, read_time
