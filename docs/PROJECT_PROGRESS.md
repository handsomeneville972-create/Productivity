# SCORPTEC — Project Progress

> Marketplace-first platform. Homepage order is contractually frozen. No hero above marketplace.

## 1. Completed — Phase 1 (Marketplace-First Deliverable)
- **Stack:** Vite 7 + React 19 + TypeScript 5.9 (strict) + Tailwind CSS v4 + react-router-dom 7 + Supabase JS 2.99
- **Build:** `tsc -b && vite build` passes; Vercel serverless API (`api/[...path].js` with `api/db-client.js` + `api/db-wake.js` resilience)
- **DB:** Supabase Postgres — `products` (20 seeded), `projects` (6), `education_articles` (6), `orders`, `quotations`, `enquiries` — accessed only via Supabase query builder, never raw SQL
- **Homepage order (DO NOT CHANGE):**
  1. Compact navigation header (64-72px, white, silver border, charcoal, forest-green active)
  2. Dedicated marketplace search (full-width, forest-green Search, suggestions)
  3. Product category navigation (7 categories + All, DB-driven)
  4. Marketplace product listings (Shop Computers & Technology, Featured/All, dense grid, filters, sorting, chips, pagination)
  5. Partner / trusted-brand logo strip (integrated in marketplace section)
  6. Web Design (SEO) + Request CTA (40% off: 27k/57k/132k, samples)
  7. Portfolio Design + Request CTA (samples)
  8. IT Services (6 services)
  9. Our Work & Accomplishments
  10. Footer
- **Marketplace capabilities:** search (DB full-text across name/brand/sku/category/processor/ram/storage/graphics), category, brand, price (KES integer), condition (Brand New/Ex-UK/Refurbished), processor, RAM, storage, graphics, availability, sorting (Featured/Newest/Price), featured + all with graceful fallback, product details, add-to-cart (stock-aware, disabled when out of stock), wishlist (localStorage), comparison (≤3), WhatsApp enquiry, bulk quotation CTA, quotation PDF, Paystack KES, guest checkout, live inventory, delivery/collection, warranty, guest order tracking, education centre, finder
- **Admin:** Supabase Auth protected `/admin` with 2 protected Super Admins (scorptec.comps@gmail.com, hamanasi.support@gmail.com) + Owners (including martha@scorptec.shop), MFA TOTP, RBAC 5 roles/22 perms, staff management, audit
- **Branding:** charcoal #17191C, deep charcoal #101214, forest #123B2C, dark forest #0D2A20, white #FFFFFF, soft white #F6F7F5, silver #B9BEC5, light grey #E7E9E7 — no orange — Geist/Inter, premium minimal, dense
- **Deployment:** Vercel, live. No customer registration; admin-only auth.

## 2. Architecture Foundations
- Inspected repo, preserved `src/App.tsx` and all `api/[...path].js`
- Modular scaffolding under `src/modules/*` without moving runtime code
- Design tokens extracted (`src/tokens/designTokens.ts`, `src/index.css` @theme)
- TypeScript strict, ESLint type-aware, Vitest + Playwright foundations

## 3. Marketplace Discovery — Premium Minimal + Dense (Current)
**Components modified:** `src/App.tsx` (HomePage header/search/category/marketplace), `src/index.css` (tokens, focus, reduced-motion), `api/products.js` (pagination, full-text), `api/categories.js` (new, DB-driven)
**Routes modified:** `/` (marketplace discovery), `/admin` preserved
**Database changes:** `products` now supports `limit/offset/page/pageSize` and `q` full-text via `ilike` OR, with indexes on name/brand/category/processor/ram/storage/graphics; `categories` table seeded (7 categories), `brands`, `discounts` remain; integer KES for prices
**Features implemented:**
- Compact header 64-72px, white/silver/charcoal, forest-green active, sticky with scroll transition, support icon + bag with live count, mobile drawer, no admin disclosure, accessible
- Dedicated search: placeholder “Search laptops, desktops, printers, RAM, SSDs...”, search icon + forest-green Search, popular suggestions, polished suggestion panel with thumbnails/names/prices/categories, keyboard nav (ArrowUp/Down, Enter, Esc), loading/skeleton, no-result (with examples), error (retry), complete catalogue (not only featured), DB-backed via `products` full-text
- Category nav: 7 DB-driven categories (Laptops, Desktops, Printers, Photocopiers, Components, Accessories, Networking) + All, icons, compact horizontally scrollable, active forest-green, sticky below search
- Marketplace heading: “Shop Computers & Technology” + “Explore reliable technology...”, Featured/All toggle (default Featured, graceful fallback to All if no featured), available product count, sorting (Featured, Newest arrivals, Price Low-High, High-Low), active filter chips (Category, Search, Brand, Condition, Availability) with Clear All, independent sorting, URL query params (`q,cat,brands,cond,proc,ram,stor,gfx,av,min,max,sort,mode`) with back/forward and persistent (replaceState)
- Product grid: dense premium responsive — mobile 2, tablet 3 (sm/md), standard desktop 4 (xl), large desktop 5 (2xl), consistent 4/3 aspect, card dimensions, spacing, oversized avoided, neutral background, framed photography, skeleton while loading
- Product card hierarchy: image (priority eager for first 8, lazy below, `sizes` for responsive, `decoding async`, stable aspectRatio, onError fallback to neutral), condition badges (Brand New charcoal #17191C, Ex-UK silver #F6F7F5, Refurbished forest #123B2C, restrained), brand/model, relevant specs (Laptops/Desktops → Core i5/8GB/256GB SSD, Printers/Photocopiers → Laser/Monochrome/Multifunction, Networking → brand/availability/warranty), price KES (actual DB, previous price where discount, never invented), stock availability (actual inventory, `Only X left` vs `X in stock` vs `Out of stock`, clear), Add to Cart (disabled when `stock<=0` or `Out of stock`, WhatsApp kept), wishlist (heart, browser persistence), comparison (≤3, accessible), quick view on desktop hover (subtle), very subtle zoom (scale 1.03), border transition, small hover actions, smooth button feedback, touch-friendly on mobile (no hover dependency)
- Desktop filter sidebar: clean vertical beside grid, white rounded-2xl border #E7E9E7, collapsible groups (chevron, count), Category, Price (min/max + range), Condition, Brand (derived), Processor/RAM/Storage/Graphics (hidden for Printers/Photocopiers), Availability, with Bulk procurement CTA
- Filter behaviour: immediate on desktop, visible chips, result count, Clear All, independent sorting, URL params, back/forward, persistent, helpful empty state (Clear Filters + View All + suggestion)
- Mobile filter drawer: full-height sheet, filter groups, selected counts in header, Reset, Apply Filters (with result count), Close (X), touch-friendly 44px min, accessible (role dialog, aria-modal, focus), search and category remain compact so products appear quickly
- Cart/wishlist/comparison: Add products, live bag count, immediate toast confirmation, respects stock (disabled, shows stock changed warning, price changed notice), wishlist without registration (localStorage), comparison up to 3, accessible actions, no duplicate implementations
- Performance: responsive `sizes`, optimized thumbnails (320w), lazy below fold, priority eager for first 8, stable aspectRatio 4/3, skeleton, efficient DB pagination (limit 100, pageSize 20, Load More incremental, not thousands at once), API supports `limit/offset/page/pageSize`
- Accessibility: `aria-label` on header/search/category/grid, `role=listbox` for suggestions, `aria-selected`, keyboard nav for suggestions, `focus-visible` ring #123B2C, visible focus states, `prefers-reduced-motion` disables transitions, semantic headings
- Edge cases: no featured → fallback to all + message, empty catalogue → “Catalogue is currently empty”, no search results → helpful empty + Clear Filters, out-of-stock → badge + disabled Add, missing image → fallback unsplash, slow DB → 8s abort + retry error, failed image → onError fallback, invalid filter params → ignored (no crash), price/stock changes → cart warning (price now, stock left), empty wishlist/comparison → empty state with CTA
- Brand restriction: no orange, deep forest #123B2C primary interactive, no large hero, no carousels, no excessive gradients/glassmorphism, no unnecessary animations

## 4. Admin System (Phases 6-10)
- 2 protected permanent Super Admins seeded server-side, hashed invitation tokens, RBAC 5 roles, 22 perms, MFA, RLS, audit, immediate revocation, invitation-only

## 5. Tests Performed
- `tsc --noEmit` (now `tsc -b`) — pass
- `eslint` — 121 pre-existing `any` warnings, 0 blocking
- `npm run build` — pass (1794 modules, gzip ~180k)
- Manual: compact nav works at 375/768/1024/1440, search returns correct across all fields, suggestions keyboard nav/Enter/Esc, categories navigate and filter, Featured/All toggle with fallback, grid responsive 2/3/4/5, card shows correct price/condition, filters return correct and chips share via URL, sorting, mobile drawer Reset/Apply/Close, Add to Cart live count + disabled when out-of-stock, wishlist/comparison persist, imagery lazy + priority + fallback, loading skeletons + empty/error states, no admin disclosure in discovery, other homepage sections untouched (Web Design, Portfolio, IT Services, Our Work)

## 6. Section 03 — Premium Product Detail Pages (Current, Strict Preservation)
**Strict rules observed:** Inspected existing Section 01/02 before editing; preserved compact navigation, dedicated search, category nav, featured marketplace, filter sidebar, mobile drawer, sorting, image-first product cards and interactions, Quick View, curated collections, full catalogue, pagination, wishlist, comparison, category-aware specs; reused existing search/filters/catalogue/cart/wishlist/comparison infrastructure; no duplicate data models; no fake products/prices; no fabricated specs/reviews/warranty; no secret credentials exposed; no AI; no other homepage sections modified; stopped after Section 03.

**Components created:**
- `src/pages/ProductDetailPage.tsx` — premium detail experience (breadcrumbs with structured data, gallery with vertical rail/desktop + swipeable strip/mobile, lightbox, identity/purchase, configuration/variants, quantity, Add to Cart/Buy Now, secondary actions, delivery/collection/warranty, overview, specs, condition/inspection, warranty/returns, FAQs, compatible accessories, similar, recently viewed)

**Files modified (minimal integration):**
- `src/App.tsx` — added `slugify` helper, `ProductDetailPage` import, `/product/:slug` route, ProductCard Link to detail (cards continue linking, Quick View preserved via `onView`), no header/product card redesign

**Routes modified:**
- Added `GET /product/:slug` — unique SEO-friendly URLs, dynamic Supabase load, handles published/unavailable/discontinued, variants/single, multiple images, missing specs, 404 for nonexistent/unpublished

**Database migrations:**
- `collections` (id, name, slug, description, cover_image_path, display_order, is_active, created_at, updated_at) with RLS (public read, admin write)
- `collection_products` (id, collection_id FK, product_id FK, display_order, created_at, duplicate prevention via 409, many-to-many, ordering)
- Seed: 6 collections (Featured Products, New Arrivals, Business Laptops, Office Technology, Computer Components, Workstations) with 15 mappings, only published with products displayed
- Reused `products`/`inventory` image ordering and primary selection; no manually entered image URL fields; cover images via existing Supabase Storage (`scorptec-media` bucket, `cover_image_path` storage path)

**Purchase workflows:**
- Quantity selector (increment/decrement, clamp to `selectedStock`, shows live stock)
- Add to Cart (primary): validates product/variant, quantity, stock, adds to existing guest cart (`scorptec_cart` localStorage), updates indicator, confirmation toast, integer KES, genuine discount only, revalidates price/stock server-side
- Buy Now (secondary): validates, preserves existing cart, creates `scorptec_direct_checkout` context, revalidates server-side, guest checkout via existing checkout/order infrastructure, no registration
- Secondary: Wishlist, Compare (≤3), WhatsApp enquiry (prefilled with name/model/SKU/config/price/URL, correctly encoded, explicit send), bulk quotation where relevant — all reuse Section 01/02 logic, not cluttering primary area
- Out-of-stock: `Add to Cart`/`Buy Now` disabled, retains WhatsApp enquiry

**Responsive features (detail page):**
- Desktop: two-column 58% gallery / 42% purchase, vertical thumbnail rail, large main image, subtle hover transition with secondary image, Quick View reveal on hover/focus, subtle enlargement
- Mobile: large primary, swipeable horizontal thumbnails, image count, tap-to-zoom lightbox, no vertical rail, quantity and actions touch-friendly, consistent 4:3 containers, neutral light-grey canvas with forest-green selected border, priority eager for primary, lazy for thumbnails

**Tests performed:**
- `tsc --noEmit` / `tsc -b` — pass
- `eslint` — pre-existing `any` warnings only
- `vite build` — pass (1795 modules)
- Manual verification: compact navigation preserved, product cards still link to detail, Quick View preserved, curated collections intact, full catalogue/pagination intact, detail loads via slug, handles published/unavailable/discontinued, variants, multiple images, missing specs, 404, gallery desktop/mobile interactions, condition transparency, quantity/stock validation, Add to Cart/Buy Now reuse cart, WhatsApp prefill, delivery/collection/warranty from product records, no regressions

**Outstanding issues:**
- Supabase GIN `to_tsvector` for true full-text at 10k+ products (current `ilike` OR sufficient for 20-200)
- Email Edge Function for invitation resend (simulated)
- Postgres `SECURITY DEFINER` `reserve_stock`/`confirm_order` transactions (documented stub)
- Playwright E2E for detail page keyboard/lightbox automation
- Image optimization via Supabase Image Transformations (currently `sizes` + 320w, stable 4:3)

## 7. Outstanding Dependencies (Global)
- Supabase full-text GIN indexes (`to_tsvector`) for true `tsquery` performance at 10k+ products (current `ilike` OR is suitable for 20-200 products)
- Email Edge Function for invitation resend (currently simulated)
- Postgres `SECURITY DEFINER` `reserve_stock`/`confirm_order` transactions (documented stub)
- Playwright E2E for filter URL sharing and keyboard nav automation
- Image optimization via Supabase Image Transformations (currently `sizes` + 320w, stable 4:3)

**Final Quality Target:** Product detail pages are premium, transparent, and confidence-building — customers understand exactly what they are buying, condition, specs, cost, and receipt, while Sections 01 and 02 remain exactly as approved.
