# SCORPTEC Section 07 — Web Design Services: Agent Implementation Spec

*Executable build document for an AI coding agent. Derived from the Section 07 implementation prompt. Work phase by phase; do not skip the Phase 1 inspection.*

## 0. How to use this document

1. Read sections 1–3 fully before touching code.
2. Execute phases 1–7 in order (section 5). Each phase has an exit gate. Do not start the next phase until the gate passes.
3. Where this document says **INSPECT**, look at the real repository and reuse what exists. Do not assume file names, table names or helpers; the names used below are proposals to be replaced by repo conventions.
4. Where this document says **MUST NOT**, treat it as a hard failure condition.
5. Finish with the delivery report (section 12).

## 1. Scope and hard guardrails

**Build:** Section 07, Web Design Services, as an incremental feature in the existing SCORPTEC Next.js full-stack site.

**Preserve (MUST NOT modify behaviour or design):** Sections 01–06: marketplace discovery/nav/search/filters, product cards and grids, product detail pages, Component Education Centre and Computer Finder, cart/guest checkout/Paystack (including verification and webhooks), bulk procurement and quotations. Also preserve existing DB tables, routes, permissions and admin functionality. Only add isolated integrations (a homepage block, an admin nav entry, additive audit-log usage).

**Stack (reuse installed versions, no upgrades):** Next.js App Router, React, strict TypeScript, Tailwind, Supabase (Postgres, Auth, Storage), Zod, Lucide, Vercel, existing Resend integration.

**Prohibited in this release:**

- AI features or AI API integrations
- Customer accounts, registration or login
- Public admin links
- Fabricated testimonials, statistics, clients, partnerships, results
- Guaranteed rankings, traffic, sales or growth claims
- Invented prices, package names, "starting from" labels, delivery timelines or response-time promises
- Orange anywhere in the design
- Portfolio/CV design as a category, field or package (separate future service)
- Any connection to Paystack or checkout

**Pricing model:** quotation only. No tiers, no estimators, budget field is informational.

## 2. Design system: Cinematic

| Token | Hex |
| --- | --- |
| Charcoal | `#17191C` |
| Deep charcoal | `#101214` |
| Deep forest green | `#123B2C` |
| Dark forest green | `#0D2A20` |
| White | `#FFFFFF` |
| Soft white | `#F6F7F5` |
| Silver | `#B9BEC5` |
| Light grey | `#E7E9E7` |

- Near-black backgrounds, restrained forest-green gradients and glows, high-contrast white type, large expressive headings, editorial and sometimes asymmetrical layouts.
- Prefer extending existing Tailwind theme tokens. Add these colours to the theme only if absent, namespaced so existing pages are unaffected.
- **Mockups:** build as React/CSS/SVG components (browser frame, phone frame, abstract UI blocks). They must be abstract or clearly illustrative. Never show fictional businesses as clients, no fake logos.
- **Motion:** subtle entrance reveals, small hovers, slow background drift. Use CSS or IntersectionObserver-based reveal; avoid heavy animation libraries unless already installed. Honour `prefers-reduced-motion` (disable transforms and parallax, keep content visible). Motion must never block interaction or hide content before JS loads.
- **Performance:** server components by default; client components only for the form, reveal wrapper and FAQ disclosure state if needed. `next/image` for raster media, lazy-load below the fold, no layout shift.

## 3. Inputs the agent must discover (Phase 1)

**INSPECT** and record answers in a short implementation map before coding:

1. Router layout: `app/` structure, route groups, shared layouts, header/footer, metadata conventions, canonical URL helper, sitemap/robots handling.
2. Homepage composition file and the exact ordering of sections; where a Web Design promo already has an "established position" below marketplace sections.
3. Existence and path of `/our-work`. If it exists, link to it and read verified projects from its data source. If not, link only if the route is real; otherwise show the graceful empty/concept state and hide or soften the CTA (do not build a fake portfolio).
4. Design-system components: buttons, cards, inputs, badges, containers, section headings, icons.
5. Supabase: migration folder and naming convention, how server clients are created (anon vs service role), RLS patterns, existing storage buckets and policies, existing sequence/reference generators (e.g. for quotes or orders).
6. Email: Resend client wrapper, templates, from-address, business notification address env var, any existing failure logging or outbox table.
7. Admin: `/scorptecadmin` layout, auth guard, role/permission model, how the two permanent Super Admins (`scorptec.comps@gmail.com`, `hamanasi.support@gmail.com`) are represented, permission keys, audit-log table and helper, admin list/detail UI patterns (tables, filters, pagination).
8. Existing rate-limiting or spam-protection utility, idempotency conventions, WhatsApp number config.
9. Existing lint, typecheck, build and test commands and test framework.

**Exit gate:** a written map listing files to create, files to touch (minimal), tables/buckets to add, env vars, permission key(s), and reused components. Any change to a Section 01–06 file must be justified in one line.

## 4. Proposed file map (adapt to repo conventions)

```
app/(site)/web-design/page.tsx
app/(site)/web-design/request/page.tsx
app/(site)/web-design/request/success/page.tsx
app/api/web-design/enquiries/route.ts        (or a server action, per convention)
components/web-design/
  hero.tsx, mockups/{browser-frame,phone-frame,ui-blocks}.tsx
  service-categories.tsx, quality-grid.tsx, capabilities.tsx
  seo-section.tsx, process-timeline.tsx, selected-work.tsx
  closing-cta.tsx, faq.tsx, reveal.tsx
  homepage-promo.tsx
  request/{wizard.tsx, step-*.tsx, progress.tsx, review.tsx, file-input.tsx}
lib/web-design/
  schema.ts            (Zod, shared client/server)
  phone.ts             (Kenyan normalisation)
  constants.ts         (project types, objectives, features, timelines, statuses)
  submit.ts            (server pipeline)
  upload.ts            (validation + storage)
  email.ts             (templates + send)
  whatsapp.ts
app/scorptecadmin/web-design-enquiries/page.tsx
app/scorptecadmin/web-design-enquiries/[id]/page.tsx
supabase/migrations/<timestamp>_web_design_enquiries.sql
```

Touching existing files is limited to: homepage composition (insert one component in its established slot), admin navigation (one entry, permission-gated), sitemap (add two public URLs), optional permission registry (one key).

## 5. Phased work plan

### Phase 1: Inspection and integration plan

Complete section 3. No code changes. **Gate:** implementation map produced.

### Phase 2: Public experience

**2.1 Homepage promo (`homepage-promo.tsx`)**

- Place in the established slot below marketplace sections. Do not reorder anything.
- Heading: "Your business deserves a better digital presence."
- Copy: "We design and develop modern websites that help businesses present themselves professionally, connect with customers and grow online."
- Desktop plus mobile mockup composition, brief service explanation.
- Primary CTA "Request Web Design" → `/web-design/request`. Secondary "Explore Our Work" → existing `/our-work` (see section 3, item 3).
- Keep it compact.

**2.2 `/web-design` page, sections in order**

| Id | Section | Required content |
| --- | --- | --- |
| A | Cinematic hero | Headline "Digital experiences. Designed to move businesses forward." Supporting copy from the prompt. CTAs "Start a Project" → `/web-design/request`, "Explore Our Work" → `/our-work`. Large desktop mockup plus phone mockup, green lighting. Must not push useful content far down on mobile. |
| B | What we build | Exactly five cards: Business Websites, E-commerce Websites, Landing Pages, Corporate and Institutional Websites, Website Redesigns. Short description plus interface illustration each. No prices. No portfolio design. |
| C | What every website should deliver | Responsive design, user-friendly navigation, clear content hierarchy, performance-conscious development, SEO foundations, appropriate security practices, accessibility-conscious design, maintainable architecture, content management where required. Add a note: final scope depends on agreed requirements. |
| D | Additional capabilities | Payment gateway integrations, booking/appointments, contact/enquiry forms, product catalogues, CMS, dashboards/admin interfaces, user accounts/auth, API integrations, analytics, multilingual, custom workflows. State they are scoped and confirmed during assessment; no feasibility promises. |
| E | SEO and Google visibility | Technical SEO foundations, search-friendly architecture, titles/metadata, descriptive URLs, heading structure, image optimisation and alt text, performance, structured data, Search Console setup where included, local SEO where relevant, content guidance where included. Include an explicit statement: no rankings, first-page placement, traffic or lead results are promised. |
| F | Development process | Six-step visual timeline: Discovery; Planning and Design; Development; Testing and Optimisation; Launch and Handover; Continued Support (where agreed). Note that timelines depend on scope. No durations. |
| G | Selected work | Read verified projects from `/our-work` if present. Label anything non-client as "Design Concept". If none, show graceful empty state or clearly labelled illustrative concept. Never show empty fake case-study cards. CTA to `/our-work` only if the route exists. |
| H | Closing CTA | Heading "Let's build something meaningful." Copy from the prompt. CTA "Start Your Project" → `/web-design/request`. |
| I | FAQs | The ten questions in section 8. Use accessible disclosure (native `details/summary` or ARIA-correct accordion). |

**2.3 Metadata:** unique title and description per page, canonical per project convention, Open Graph, semantic headings (one `h1`), alt text. Structured data only if accurate (for example `Service` or `Organization` already used by the site). No ratings or reviews in schema.

**Gate:** both CTAs resolve, page works at 360px, 768px and 1280px+, reduced-motion verified, no orange, no prohibited claims (grep copy for "guarantee", "rank", "from KES", "starter", "premium package").

### Phase 3: Guided enquiry frontend (`/web-design/request`)

A five-step wizard with progress indicator, Back/Continue, inline validation, required/optional markers, final review, loading state, and no login.

**State:** one form-state object held in the wizard (React state or reducer), mirrored to `sessionStorage` so refresh or navigation does not lose input. Never store the file blobs; keep file metadata and require re-selection after refresh, with a visible notice. Clear the stored draft on successful submit.

**Validation:** per-step Zod schemas (subset of the full schema). Continue is blocked until the step passes. Errors are linked to fields with `aria-describedby`, an error summary receives focus on failed Continue, labels are real `<label>` elements, focus rings visible, inputs at least 16px on mobile to prevent zoom, touch targets at least 44px.

| Step | Heading | Fields |
| --- | --- | --- |
| 1 | What are we building? | `projectType` (single select, required): Business Website, E-commerce Website, Landing Page, Corporate or Institutional Website, Website Redesign, Custom Web Application, Not Sure Yet. `projectTypeNotes` optional. If Website Redesign: optional `existingWebsiteUrl`. If Custom Web Application: `customAppDescription` required. |
| 2 | Tell us about your business. | `businessName` (required), `industry` (required), `businessDescription` (required), `targetAudience` (optional or required per repo UX; default required, short), `objectives` (multi, at least 1): Establish an online presence, Generate enquiries, Sell products online, Accept online payments, Showcase services or projects, Allow bookings, Share information, Improve an existing digital presence, Other. `objectivesNotes` optional. If "Other" selected, require a short text. |
| 3 | What should your website do? | `features` (multi, at least 1; "Not sure yet" allowed): Product catalogue, Shopping cart and checkout, Online payment integration, Booking or appointment system, Contact forms, Enquiry management, CMS/content editing, Customer accounts, Administrative dashboard, Blog or articles, Search functionality, Analytics integration, SEO support, Multilingual content, API or third-party integration, Custom functionality, Not sure yet. `additionalRequirements` optional. If "Custom functionality" selected, encourage a description. Include a note that selections are requirements to assess, not promises. |
| 4 | Let's understand the project scope. | `budgetDescription` (optional free text in KES, plus "Not sure yet" option). `timelinePreference` (single select): As soon as practical, Within one month, Within one to three months, Flexible / no fixed deadline, Not sure yet. `referenceUrls` (up to 5 valid URLs, optional), `referenceNotes` optional, optional file upload. Add helper text that timeline is a preference, not a commitment, and budget is not a price. |
| 5 | Where can we reach you? | `fullName`, `email`, `phone` (all required). `preferredContactMethod` optional (Phone call, WhatsApp, Email). `additionalComments` optional. Full review summary with an "Edit" link per section that jumps to that step and returns state intact. Consent checkbox, initially unticked, required, with a privacy notice link to the site's existing privacy page (if none exists, link to the existing legal route and note it in the report; do not invent policy claims). |

**Phone handling (`lib/web-design/phone.ts`):** accept `07XXXXXXXX`, `01XXXXXXXX`, `+2547XXXXXXXX`, `+2541XXXXXXXX` (and tolerate spaces, hyphens, parentheses, and `2547...` without plus). Strip separators, then normalise to `+254` followed by nine digits starting with 7 or 1. Reject anything else. The same module is imported by client and server so behaviour is identical. Unit-test both valid and invalid cases (too short, letters, `+254 6...`, `00254...` decide and document).

**Duplicate submission protection (client):** disable submit while pending, generate an `idempotencyKey` (UUID) once per wizard session and send it with the request, retain it until success so a retry reuses it.

**Success route:** `/web-design/request/success` reads the reference from a short-lived, non-guessable mechanism per repo conventions (for example redirect with the reference as a query parameter plus server confirmation that it exists, or a signed value). It must not display internal data, attachment paths or admin info. If accessed with no valid reference, redirect to `/web-design`.

**Gate:** all five steps pass manual keyboard-only walkthrough; back/forward preserves input; conditional fields appear and disappear correctly; mobile usable at 360px.

### Phase 4: Backend and database

**4.1 Migration (isolated, additive only).** Table `web_design_enquiries` (adapt naming to conventions):

```sql
create table public.web_design_enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  full_name text not null,
  email text not null,
  phone text not null,
  preferred_contact_method text,
  business_name text not null,
  industry text not null,
  business_description text not null,
  target_audience text,
  project_type text not null,
  project_type_notes text,
  existing_website_url text,
  project_objectives jsonb not null default '[]'::jsonb,
  required_features jsonb not null default '[]'::jsonb,
  additional_requirements text,
  budget_description text,
  timeline_preference text,
  reference_urls jsonb not null default '[]'::jsonb,
  reference_notes text,
  additional_comments text,
  attachment_paths jsonb not null default '[]'::jsonb,
  consent_at timestamptz not null,
  status text not null default 'new',
  internal_notes text,
  assigned_admin_id uuid,
  notification_status jsonb not null default '{}'::jsonb,
  constraint wde_status_chk check (status in ('new','under_review','requirements_clarification','scope_assessment','awaiting_internal_review','proposal_preparation','proposal_sent','awaiting_client_response','converted','declined','closed'))
);
```

Also create: indexes on `created_at desc`, `status`, `lower(email)`, `project_type`; a trigger for `updated_at`; length check constraints on text columns; a **reference sequence** (`create sequence web_design_enquiry_seq`) with a SQL function `next_web_design_reference()` that returns `'SC-WD-' || extract(year from now())::text || '-' || lpad(nextval(...)::text, 6, '0')`. Decide in Phase 1 whether the counter resets per year (needs a per-year counter table with `insert ... on conflict do update ... returning`, which is concurrency-safe) or continues globally. The year must come from the real server date, never hard-coded. Adjust `assigned_admin_id` to reference the admin identity model found in Phase 1 (foreign key only if safe). Use `internal_notes` as a simple field only if the audit/notes pattern in the repo does not already provide a notes table; otherwise create `web_design_enquiry_notes` (enquiry id, author, body, created\_at) so notes are append-only and attributable.

**RLS:** enable on all new tables with **no public policies**. All writes by the public form go through the server using the service-role client. Admin reads go through server code that verifies admin permission first, or through RLS policies keyed to the existing admin role mechanism (follow what the repo already does).

**Storage:** private bucket `web-design-attachments` (`public = false`), no public policies, file size limit set at bucket level, allowed MIME types set at bucket level where supported.

**4.2 Zod schemas (`schema.ts`).** One strict schema (`.strict()`), composed from step schemas. Trim and collapse whitespace, enforce max lengths (for example name 120, business description 2000, comments 2000, each URL 2048), validate email, normalise phone, validate URLs as `http`/`https` only, enums from `constants.ts`, arrays capped (objectives at most 9, features at most 17, reference URLs at most 5), `consent` must be literally `true`. Strip control characters. Never trust client-computed values.

**4.3 Submission pipeline (`submit.ts`), in order:**

1. Rate limit by IP (and email hash) using the existing utility; if none exists, implement a small Supabase-backed or in-memory-plus-DB limiter and note limits in the report (suggest, for example, 5 submissions per hour per IP, configurable).
2. Spam protection: hidden honeypot field plus minimum-time-to-submit check. On trigger, return a generic success-looking response without saving, or a quiet rejection. No intrusive CAPTCHA.
3. Parse multipart form data. Validate fields with Zod.
4. **Idempotency:** look up `idempotency_key`; if a row exists, return the original reference and skip all side effects.
5. Validate files (section 4.4).
6. Upload files to the private bucket under `enquiries/<random-uuid>/<random-uuid>.<ext>`.
7. Insert the enquiry row (reference generated by the DB function inside the insert transaction or via RPC). If insert fails after upload, delete the uploaded objects.
8. After the row is committed, fire notifications (section 4.5). Wrap them so exceptions never propagate into the response.
9. Return `{ ok: true, reference }` only. No paths, IDs or internal data.

Error responses: typed field errors for validation (HTTP 422), 429 for rate limit, generic 500 for everything else with a safe message and a request id for support. Log server errors without PII where possible.

**4.4 File validation (`upload.ts`).**

- Allow: PDF, DOC, DOCX, TXT, PNG, JPG/JPEG, WEBP (adjust to confirmed needs). Maximum 3 files, 5 MB each, 10 MB total (configurable constants).
- Check extension, declared MIME type **and** magic bytes (for example `%PDF`, `PK\x03\x04` for docx, PNG/JPEG/WEBP signatures). Reject mismatches.
- Reject executables, scripts, archives, SVG, HTML, double extensions such as `.pdf.exe`.
- Generate random storage names; store the original filename only as sanitised metadata for display (inside `attachment_paths` objects: `{ path, originalName, size, mime }`).
- Never expose bucket paths publicly.

**4.5 Notifications (`email.ts`).**

- **Internal:** to the configured business notification address (env var). Subject includes the reference. Body: reference, client name, business name, project type, email, phone, budget text if supplied, timeline preference, short summary (truncated), and a link to `/scorptecadmin/web-design-enquiries/<id>` (admin login required). No attachment URLs.
- **Customer acknowledgement:** use the exact intent of this wording: "Thank you for considering SCORPTEC for your website project. Your enquiry has been received and recorded under reference \[REFERENCE\]. Our team will review the requirements you submitted and contact you using the details provided." No price, no quotation, no response-time promise. Escape all user-provided values in HTML; use plain-text alternative.
- **Failure handling:** wrap each send, record result in `notification_status` (`{ internal: 'sent'|'failed', customer: ..., lastError, attemptedAt }`), surface a "notification failed" badge in the admin detail page with a **Retry** action. The enquiry is never rolled back because of email failure.

**Gate:** a valid submission persists; invalid ones are rejected server-side even when client checks are bypassed; the same idempotency key returns the same reference; 50 concurrent inserts yield 50 unique references.

### Phase 5: Email and WhatsApp

Email is covered in 4.5; finish templates and verify in a sandbox or with real credentials if provided. If real credentials are unavailable, do not claim delivery works; state "unit-tested with mocked provider only".

**WhatsApp (`whatsapp.ts`):** read the verified business number from the existing config or env var. If absent, do not render the button. Build `https://wa.me/<digits>?text=<encoded>` with a prefilled message containing the reference, client name and a one-line statement that a Web Design enquiry was submitted. Render as a user-initiated link on the success page only. Never send automatically. Never invent a number.

### Phase 6: Admin management

- Add nav entry under `/scorptecadmin` pointing to `/scorptecadmin/web-design-enquiries`, visible only to users with the new or reused permission.
- **Authorization (server-side, every request and every mutation):** verify session, verify admin, verify permission. The two permanent Super Admins always pass and must remain unaffected. Side admins pass only if the permission is granted via the existing mechanism. Add a permission key (for example `web_design_enquiries`) only through the existing registry pattern, additively. Direct URL access without permission returns the app's standard forbidden/redirect behaviour.
- **List page:** columns reference, client name, business name, email, phone, project type, submitted date, status, assigned admin. Search (reference, name, email, business; use `ilike` with sanitised input or full-text index), status filter, date range filter, sort (date, status, name), server-side pagination (for example 20 per page).
- **Detail page:** structured, readable brief grouped by the five form steps; contact actions using verified details (`mailto:`, `tel:`, WhatsApp link built from the stored phone); status dropdown with the eleven statuses (display labels: New, Under Review, Requirements Clarification, Scope Assessment, Awaiting Internal Review, Proposal Preparation, Proposal Sent, Awaiting Client Response, Converted, Declined, Closed); assignee selector limited to authorised admins; internal notes in a visually separate panel; notification status with retry; attachment list where each download generates a short-lived signed URL (for example 60 seconds) on demand via a server action or route that re-checks permission.
- **Audit log:** write entries through the existing audit helper for status changes, assignment changes, note additions, attachment access and notification retries (actor, enquiry id/reference, old and new values, timestamp). If the existing audit table cannot represent these, add compatible rows without changing its schema destructively.
- Status changes never auto-set Converted.

**Gate:** unauthenticated and unauthorised requests are denied for list, detail, mutation and attachment endpoints; Super Admins retain access; audit rows appear.

### Phase 7: Testing and hardening

See section 9. Run lint, typecheck, build and the full existing test suite. Fix regressions.

## 6. Environment variables (names only)

Reuse existing ones where present. Likely new or confirmed:

- `WEB_DESIGN_NOTIFICATION_EMAIL` (or reuse the existing business notification address)
- `NEXT_PUBLIC_SITE_URL` (for absolute links and canonical, if not already defined)
- `NEXT_PUBLIC_WHATSAPP_NUMBER` or the existing equivalent
- `SUPABASE_SERVICE_ROLE_KEY` (server only, already present; never import in client code)
- `RESEND_API_KEY`, `EMAIL_FROM` (existing)

Never print secret values. Ensure the service-role client lives only in server-only modules (`import 'server-only'`).

## 7. Content rules checklist (run on all copy)

- No prices, "from", tiers, package names or estimate widgets.
- No guarantees about rankings, traffic, leads, sales, growth or delivery dates.
- No invented clients, testimonials, stats, partnerships, case studies.
- Concept visuals are labelled "Design Concept".
- No portfolio/CV design anywhere in this feature.
- Capabilities are described as scoped during assessment.
- No orange (check Tailwind classes, gradients, SVG fills, email templates).

## 8. FAQ content (ten required items)

1. **What types of websites does SCORPTEC develop?** Business websites, e-commerce websites, landing pages, corporate and institutional websites, and website redesigns, plus custom web applications assessed case by case.
2. **Can SCORPTEC redesign an existing website?** Yes; improved design, usability, structure and performance, assessed against the current site.
3. **Can my website accept online payments?** Payment integrations can be scoped into a project; feasibility and the provider are confirmed during assessment.
4. **Can I manage my website content after launch?** Content management can be included where required and agreed.
5. **Will my website work on mobile devices?** Responsive design is a core aim of every project.
6. **Do you provide SEO services?** SEO foundations can be built into development; no specific rankings or traffic are promised.
7. **How long does website development take?** Duration is established after requirements and scope are reviewed.
8. **How much does a website cost?** Quotations are personalised and depend on requirements, complexity, integrations and project scope.
9. **Do you provide website maintenance?** Maintenance or support can be arranged where agreed as part of the project; terms are confirmed in the proposal.
10. **Can I request functionality specific to my business?** Yes; describe it in the enquiry and it will be assessed.

Optionally add `FAQPage` structured data only if the visible FAQ text matches exactly.

## 9. Test plan

**Unit tests**

- Phone normaliser: valid `0712345678`, `0112345678`, `+254721113717`, `+254112345678`, spaced and hyphenated variants; invalid short, long, letters, wrong prefixes.
- Zod: each step schema and full schema; conditional requirements (Custom Web Application description, "Other" objective); consent must be `true`; arrays and length caps; URL protocol restriction.
- File validator: magic-byte mismatch, oversize, disallowed extension, double extension.
- Reference generator: format `SC-WD-<YYYY>-<6 digits>`; year follows system date (mock clock across New Year).
- WhatsApp URL builder: encoding, hidden when number missing.

**Integration tests (against a local or test Supabase if available)**

- Valid submission creates row, returns reference, status `new`, consent timestamp set.
- Replay with same idempotency key returns same reference, no duplicate row, no duplicate emails.
- Concurrent submissions yield unique references.
- Email provider mocked to throw: row persists, `notification_status` records failure, response still success.
- Upload failure and insert failure cleanup paths.
- Rate limit returns 429 after threshold.
- Honeypot and too-fast submissions are not stored.
- Anonymous requests to the bucket and table are denied.
- Admin routes: anonymous denied, side admin without permission denied, side admin with permission allowed, both Super Admins allowed; signed URL endpoint re-checks permission.

**E2E (Playwright or the repo's runner)**

- Complete the five-step flow, go back and forth with state retained, edit from review, submit, reach success.
- Keyboard-only completion; error summary focus.
- Mobile viewport (360×800) completion.
- Reduced-motion emulation.
- CTAs on homepage and `/web-design` navigate to the right routes.

**Regression**

- Run all existing tests plus a smoke pass of: homepage order, search/filter, product list and detail, Computer Finder, cart and checkout up to the Paystack handoff, bulk quotation submit, admin login and an existing admin page.
- Confirm `git diff` for Sections 01–06 files is empty except the single homepage insertion and admin nav entry.

**Static checks:** lint, `tsc --noEmit`, production build, grep for orange colour classes and prohibited copy, Lighthouse spot check on `/web-design` for accessibility and performance.

## 10. Acceptance checklist

Copy the acceptance criteria into the final report with pass/fail and evidence for each:

- **Public:** pages load; homepage promo in approved slot with marketplace unchanged; five categories; capability and SEO copy accurate; process present; no fabricated work; CTAs work; Portfolio Design separate.
- **Form:** five steps; progress updates; back preserves data; conditional fields; client and server validation; Kenyan phone formats; accurate review; consent required and initially unticked; duplicate protection; mobile verified.
- **Backend:** rows saved; unique references; private attachments; unauthorised access blocked; service-role key server-only; persistence survives email failure; clear error handling.
- **Communication:** internal and customer emails; failures logged and recoverable; WhatsApp optional and manual; no invented prices or promises.
- **Admin:** Super Admin privileges retained; side-admin permissions respected; public cannot read records; search/filter work; details and attachments protected; status and notes work; actions audited.
- **Regression:** marketplace, listings and filters, product pages, Computer Finder, cart/checkout, Paystack verification, bulk quotes, admin auth all intact.

## 11. Common pitfalls to avoid

- Hard-coding the year or counter in references.
- Putting the service-role key in a client component or `NEXT_PUBLIC_` variable.
- Trusting client-side validation or MIME type from the browser.
- Returning storage paths or internal ids to the browser.
- Making email a blocking step of the transaction.
- Using localStorage for sensitive input (prefer sessionStorage, exclude files, clear on success).
- Reading the success reference from a guessable, enumerable source.
- Adding the admin link anywhere public, including the footer or sitemap (also exclude `/scorptecadmin` from sitemap and keep `noindex`).
- Editing global CSS or shared components in ways that alter Sections 01–06.
- Building a fake `/our-work` to satisfy a CTA.

## 12. Final delivery report (required format)

1. What was implemented.
2. New routes and components.
3. Migrations and storage configuration.
4. New environment variables (names only).
5. Admin permissions added or reused.
6. Email setup requirements.
7. Tests performed with actual results; explicitly mark anything only mocked or not run.
8. Configuration still needed from SCORPTEC (notification email, WhatsApp number, verified work media, privacy page, Resend domain verification).
9. Confirmation that Sections 01–06 were preserved, with the diff evidence.

Do not claim any integration works unless it was actually tested.
