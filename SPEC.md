# Technical Specification (`SPEC.md`): Indian Naval Maritime Museum (Fort Kochi)

**Version:** 1.2  
**Target Domain:** `https://www.indiannavalmaritimemuseum.com`  
**Status:** Production-Hardened & Cross-Audited Architecture Blueprint  

---

## 1. System Overview & Tech Stack

This specification defines the ground-up rebuild of the **Indian Naval Maritime Museum (Fort Kochi)** web platform. It replaces the fragmented PHP 8.3 pages with a unified, database-driven, role-based web application that serves both **public visitors** and **museum staff / In-Charge** from a single source of truth.

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Framework** | **Next.js (App Router, TypeScript)** | Unified SSR/RSC public pages, protected `/admin` portal, legacy `301` redirects, and backend API Route Handlers |
| **Styling & UI** | **Tailwind CSS** + `Cinzel` & `Manrope` | Responsive naval-heritage design system with accessible components (`<button>`, `aria-label`, `alt`) |
| **Database** | **PostgreSQL** + **Prisma ORM** | Single source of truth for ticket tiers, timings, bookings, artifacts, videos, events, gallery, and staff accounts |
| **Validation** | **Zod** | Strict request/form schema validation on both client and server |
| **Authentication** | **HttpOnly Signed Session Cookies** + **Argon2id** | Stateless JWT or DB-backed session tokens for `/admin` RBAC + CLI/admin password recovery |
| **Payment Gateway** | **ICICI Bank EasyPay** | Server-signed AES-encrypted redirect checkout, verified callback (`303` redirect), and S2S status reconciliation |
| **Media Storage** | **S3-Compatible Object Storage (Cloudflare R2 / AWS S3)** | Direct pre-signed `PUT` uploads for artifact WebP/AVIF images, MP3 audio guides, gallery photos, event posters, and private career resumes |
| **Analytics** | **Plausible / Google Analytics 4 (GA4)** | Client-side public traffic, city/region, and exhibit popularity tracking |
| **Email / Pass** | **Resend / Nodemailer + `qrcode` + PDFKit** | Generates unguessable QR passes, itemized PDF receipts, confirmation emails, and daily In-Charge digests |
| **Security & Ops** | **Cloudflare Turnstile + Redis/DB Rate Limiter + Sentry + Cron** | Bot protection, distributed rate limiting, error/payment alerting, stale `PENDING` reconciliation, and 8:30 PM IST digests |

---

## 2. High-Level Architecture

```mermaid
flowchart LR
    V["Public Visitor"] -->|"HTTPS"| PUB["Public Routes (/, /collections, /book-ticket)"]
    S["Museum Staff / In-Charge"] -->|"/admin/login"| AUTH["Auth Guard & RBAC Middleware"]
    AUTH -->|"ADMIN / GATE_STAFF"| ADM["Admin Portal (/admin/*)"]

    PUB -->|"RSC / API"| API["Next.js Backend (Route Handlers & Server Actions)"]
    ADM -->|"Authenticated API"| API

    API -->|"Prisma"| DB[("PostgreSQL (Single Source of Truth)")]
    API -->|"Pre-signed URLs"| OBJ[("Object Storage + CDN (Images, MP3, Resumes)")]
    API <-->|"AES Encrypted Payload, Callback & Status Check"| PAY["ICICI EasyPay Gateway"]
    PUB -.->|"Tracking Snippet"| ANA["Web Analytics (GA4 / Plausible)"]
```

---

## 3. Role-Based Access Control (RBAC) & Authentication

Think of the platform like the physical museum: anyone can enter the public lobby, but only staff with a verified keycard can enter the back office or operate the entry gate.

### 3.1 Roles & Permissions Matrix

| Role | Access Scope | Allowed Routes & Actions |
|------|--------------|--------------------------|
| **`PUBLIC`** (Unauthenticated) | Public museum pages | Browse `/`, `/about`, `/collections`, `/collections/[slug]`, `/gallery`, `/events`, `/videos`, `/downloads`, `/contact`, `/careers`, `/privacy-policy`, `/terms`, `/refund-policy`; book tickets at `/book-ticket`; view pass via `/booking/confirmation/[token]`; recover pass at `/booking/recover`; submit contact/career forms. |
| **`GATE_STAFF`** | Entry gate operations | `/admin` (today's check-in & walk-in summary only) and `/admin/gate` (lookup tickets by `qr_token` or `booking_code`, mark `PAID` tickets as `CHECKED_IN`, and **log physical Walk-In counter sales** via Cash / Gate UPI). **Cannot** void/refund sales, edit ticket prices, timings, artifacts, or staff. |
| **`ADMIN`** (In-Charge) | Full museum back office | Full access to `/admin/*`: view daily gross/net revenue & booking reports, export date-range CSVs, process refunds or void mistaken walk-in entries, edit `ticket_tiers` & `site_settings` (timings/closed days/guidelines), CRUD `artifacts` + MP3 audio guides, manage `videos`, `events`, `gallery`, `downloads`, `careers`, `contact_inquiries`, and `users`. |

### 3.2 Authentication, Session Security & Account Recovery
1. **Login (`POST /api/auth/login`):**
   - Accepts `email` and `password`.
   - Rate-limited (max 5 failed attempts per IP/email per 15 minutes).
   - Verifies password against `users.password_hash` using **Argon2id** (or `bcrypt` cost 12).
   - Rejects inactive accounts (`is_active = false`).
   - Issues a signed session cookie (`inmm_session`) with flags: `HttpOnly`, `Secure` (in production), `SameSite=Lax`, `Path=/`, `Max-Age=28800` (8 hours).
2. **Route & API Protection (Edge + Node Split):**
   - **Edge Middleware (`src/middleware.ts`):** Intercepts `/admin/:path*` (excluding `/admin/login`). Uses Edge-compatible Web Crypto (`jose` / `crypto.subtle`) to verify the signed `inmm_session` JWT without DB calls; missing or invalid tokens redirect to `/admin/login`.
   - **Node RSC & API Guards (`requireRole`):** `src/app/admin/(protected)/layout.tsx` (leaving `/admin/login` outside the protected group to avoid redirect loops) and every `/api/admin/**` handler / Server Action re-verify the token AND query PostgreSQL (`users.is_active === true` and `users.role` in `['ADMIN']` or `['ADMIN', 'GATE_STAFF']`), returning `401` or `403` on failure.
3. **Logout (`POST /api/auth/logout`):** Clears `inmm_session` cookie (and revokes session ID if DB-backed).
4. **Password Reset & Self-Lockout Protection:**
   - `ADMIN` can reset passwords for `GATE_STAFF` and other staff in `/admin/users`.
   - `PATCH /api/admin/users/[id]` forbids self-deactivation, self-demotion, and deactivating/demoting the **last active `ADMIN`**.
   - Provide a secure server-side CLI script (`npm run admin:reset-password -- --email=...`) so a locked-out `ADMIN` can always be recovered by the server operator.
5. **Audit Logging:** All `ADMIN` and `GATE_STAFF` mutations (price edits, timing updates, gate check-ins, walk-in sales, refunds, voids, artifact edits) write an entry to `audit_logs`.

---

## 4. Database Schema (PostgreSQL — Single Source of Truth)

All public pages and admin screens read from the same PostgreSQL tables, eliminating hardcoded duplicates (such as the legacy `₹80` vs `₹50` price mismatch and `"Open Daily"` vs `"monday is off"` contradiction). All timestamps are stored as `TIMESTAMPTZ` (UTC) and converted to **`Asia/Kolkata` (IST, UTC+05:30)** for daily operational boundaries, metrics, gate validation, and accounting exports.

### 4.1 Entity-Relationship Overview

```mermaid
erDiagram
    users ||--o{ bookings : "checks in (checked_in_by)"
    users ||--o{ audit_logs : "performs"
    ticket_tiers ||--o{ booking_items : "priced from"
    bookings ||--|{ booking_items : "contains"

    users {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role "ADMIN | GATE_STAFF"
        boolean is_active
        timestamp created_at
    }

    site_settings {
        string key PK
        jsonb value
        timestamp updated_at
    }

    ticket_tiers {
        uuid id PK
        enum code UK "ADULT | CHILD | FOREIGN"
        string label
        int price_inr
        string description
        boolean is_active
        int sort_order
    }

    bookings {
        uuid id PK
        string booking_code UK
        string access_token UK
        string qr_token UK
        enum source "ONLINE | WALK_IN"
        enum payment_method "ICICI_EASYPAY | CASH | GATE_UPI"
        string visitor_name
        string visitor_email
        string visitor_phone
        date visit_date
        string time_slot
        int total_amount_inr
        enum payment_status "PENDING | PAID | FAILED | EXPIRED | REFUNDED | VOIDED"
        string icici_txn_ref
        string refund_or_void_reason
        timestamp refunded_or_voided_at
        uuid refunded_or_voided_by FK
        timestamp expires_at
        timestamp paid_at
        timestamp checked_in_at
        uuid checked_in_by FK
        timestamp created_at
    }

    booking_items {
        uuid id PK
        uuid booking_id FK
        uuid tier_id FK
        int quantity
        int unit_price_inr
        int line_total_inr
    }

    artifacts {
        uuid id PK
        int legacy_id UK
        string slug UK
        string title
        enum category "SHIPS_SUBMARINES | WEAPONS | UNIFORMS | MODELS"
        string summary
        text history_markdown
        string image_url
        string audio_url
        int view_count
        int audio_play_count
        int sort_order
        boolean is_published
        timestamp created_at
    }
```

- **`site_settings`**: `key` (PK), `value` (`jsonb`), `updated_at` — stores weekday/weekend timings, recurring `closed_weekdays` (`0 = Sunday … 6 = Saturday`, JS `getDay()` convention), specific holiday `closed_dates`, separate `weekday_slots` and `weekend_slots` (each with `code`, `start_time`, `end_time`, `cutoff_minutes`, `max_capacity`), `max_advance_booking_days` (default `60`), `max_tickets_per_order` (default `20`), `walkin_bypasses_online_cap` (default `true`), visitor guidelines, curated testimonials / Google Reviews URL, contact info, and official social URLs.
- **`ticket_tiers`**: `id`, `code` (`ADULT | CHILD | FOREIGN`), `label`, `price_inr`, `description`, `is_active`, `sort_order`.
- **`bookings`**:
  - `id` (UUID PK), `booking_code` (unique human-readable ref, e.g. `INMM-20261211-X7K9Q2` using unambiguous Crockford/base32-style characters `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` with collision retry)
  - `access_token` (unique, **cryptographically random 256-bit hex token** — required to open `/booking/confirmation/[token]`, poll status, and download PDF receipts; prevents PII/QR enumeration via `booking_code`)
  - `qr_token` (unique, **cryptographically random 256-bit hex or HMAC-SHA256 token** — embedded in the QR code for gate scanning; never derived from `booking_code`)
  - `source` (`ONLINE | WALK_IN`), `payment_method` (`ICICI_EASYPAY | CASH | GATE_UPI`)
  - `visitor_name`, `visitor_email` (nullable for walk-ins), `visitor_phone` (nullable for walk-ins)
  - `visit_date` (`DATE`), `time_slot` (`STRING`), `total_amount_inr` (`INT`)
  - `payment_status` (`PENDING | PAID | FAILED | EXPIRED | REFUNDED | VOIDED`), `icici_txn_ref` (nullable), `refund_or_void_reason` (nullable `TEXT`), `refunded_or_voided_at` (nullable `TIMESTAMPTZ`), `refunded_or_voided_by` (nullable FK `users`)
  - `expires_at` (`TIMESTAMPTZ`, set to `created_at + 20 mins` for `ONLINE` `PENDING` bookings)
  - `paid_at`, `checked_in_at`, `checked_in_by` (FK `users`), `created_at`
- **`booking_items`**: `id`, `booking_id` (FK), `tier_id` (FK), `quantity` (`INT`, `> 0`), `unit_price_inr`, `line_total_inr`.
- **`artifacts`**: `id`, `legacy_id` (nullable unique `INT` for `301` redirect from `/collection-details.php?id=<id>`), `slug` (unique), `title`, `category` (`SHIPS_SUBMARINES | WEAPONS | UNIFORMS | MODELS`), `summary`, `history_markdown` (sanitized on render), `image_url`, `audio_url`, `view_count` (`INT` default `0`), `audio_play_count` (`INT` default `0`), `sort_order`, `is_published`, `created_at`.

### 4.2 Additional Content & Operations Tables

- **`videos`**: `id`, `title`, `youtube_video_id` (validated 11-char ID so malformed URLs like double-`?` cannot happen), `caption`, `is_featured_home` (`BOOLEAN`), `sort_order`, `is_published`, `created_at`.
- **`events`**: `id`, `title`, `type` (`EVENT | ANNOUNCEMENT`), `event_date` (nullable `DATE`, validated so invalid/zero dates like `-0001` can never be stored or rendered), `status` (`DRAFT | PUBLISHED`), `expires_at` (nullable `TIMESTAMPTZ` — auto-hides expired holiday/closure notices), `description`, `poster_url`, `created_at`.
- **`gallery_items`**: `id`, `title`, `alt_text` (required), `image_url`, `category`, `sort_order`, `is_published`.
- **`downloads`**: `id`, `title`, `description`, `file_url`, `file_size_bytes`, `is_published`, `created_at`.
- **`career_applications`**: `id`, `full_name`, `email`, `phone`, `position` (`Museum Guide | Administrative Staff | Security Personnel | Archivist | Technical Support`), `resume_key` (private `STORAGE_PRIVATE_BUCKET` object key), `message`, `status` (`NEW | REVIEWED | SHORTLISTED | REJECTED`), `created_at`.
- **`contact_inquiries`**: `id`, `inquiry_type` (`GENERAL | SCHOOL_GROUP`), `name`, `email`, `phone`, `institution_name` (nullable), `group_size` (nullable), `preferred_date` (nullable), `message`, `status` (`OPEN | RESOLVED`), `created_at`.
- **`audit_logs`**: `id`, `actor_id` (FK `users`), `action`, `entity_type`, `entity_id`, `metadata` (`jsonb`), `created_at`.

### 4.3 Required Database Indexes
- `bookings(visit_date, time_slot, payment_status)` — fast slot capacity checks and gate day-views.
- `bookings(paid_at)` — fast IST daily revenue queries and accounting CSV exports.
- `bookings(payment_status, expires_at)` — fast cron sweeps for stale `PENDING` bookings.
- `artifacts(category, is_published, sort_order)` — fast filtered catalog pagination.
- `events(status, expires_at, event_date)` — fast active events/announcements queries.

> **Why `booking_items.unit_price_inr` Matters:** Snapshotting the unit price at checkout ensures that if the In-Charge updates Adult tickets from `₹80` to `₹100` next month, historical revenue reports remain 100% accurate.

---

## 5. Ticket Booking, ICICI EasyPay & Gate Check-In Flow

### 5.1 End-to-End Payment Sequence

```mermaid
sequenceDiagram
    actor Visitor
    participant UI as /book-ticket
    participant API as Backend API
    participant DB as PostgreSQL
    participant ICICI as ICICI EasyPay
    actor Gate as Gate Staff (/admin/gate)

    Visitor->>UI: Select date, time slot & ticket quantities
    UI->>API: POST /api/bookings (name, email, phone, date, slot, items)
    API->>DB: Acquire advisory lock (visit_date, time_slot) & check capacity
    API->>DB: Compute total_amount_inr from ticket_tiers & insert PENDING booking
    API-->>UI: Return encrypted ICICI EasyPay URL & form params
    UI->>ICICI: Redirect visitor to ICICI EasyPay checkout
    Visitor->>ICICI: Completes UPI / Card / NetBanking payment
    ICICI->>API: POST /api/payments/icici/callback (encrypted response)
    API->>API: Decrypt & verify signature, txn ref, and amount
    API->>DB: Idempotently update PENDING/EXPIRED -> PAID, set paid_at
    API-->>Visitor: Redirect to /booking/confirmation/[access_token]
    Visitor->>Gate: Presents QR Pass at Fort Kochi entry gate
    Gate->>API: POST /api/admin/gate/checkin (qr_token or booking_code)
    API->>DB: Verify PAID, today (IST) & unchecked -> set checked_in_at
```

### 5.2 Critical Payment, Capacity & Gate Security Rules
1. **Never Trust Client Totals & Price-Change Guard:** `POST /api/bookings` **always** queries `ticket_tiers` in PostgreSQL to calculate `total_amount_inr`, enforces `SUM(quantity) >= 1` and `SUM(quantity) <= max_tickets_per_order` (default `20`; larger groups are directed to the School/Group Inquiry form on `/contact`), and compares against client-submitted `expectedTotalInr` (returning `409 PRICE_CHANGED` if `ADMIN` updated tariffs mid-checkout).
2. **Closed Days, Advance Horizon, Past-Slot Cutoff & Race-Safe Capacity:** `POST /api/bookings` rejects `visit_date` values in the past (IST), beyond `max_advance_booking_days` (default `60`), matching `closed_weekdays` (`0 = Sunday … 6 = Saturday`) / `closed_dates`, or matching a `time_slot` on `visit_date === today (IST)` whose `cutoff_minutes` window has passed. Inside a PostgreSQL transaction, acquire `pg_advisory_xact_lock(hashtext(visit_date || ':' || time_slot))` before summing active `PAID` + non-expired `PENDING` online tickets against that slot's `max_capacity`.
3. **Stale `PENDING` Reconciliation & Late-Payment Protection:**
   - Online `PENDING` bookings expire after **20 minutes** (`expires_at`).
   - Before `/api/cron/expire-bookings` marks an expired `PENDING` booking as `EXPIRED`, it **queries ICICI EasyPay's transaction status API** to catch visitors whose browser dropped after paying. If ICICI confirms success, the cron finalizes the booking as `PAID` and emails the pass; otherwise it marks it `EXPIRED`.
   - If a verified ICICI success callback arrives *after* the booking was already marked `EXPIRED`, `/api/payments/icici/callback` transitions `EXPIRED → PAID` (never leaving a paying visitor without a ticket) and logs a Sentry warning if the slot slightly exceeded capacity.
4. **Idempotent Callback, `303` Redirect & Verification:** `/api/payments/icici/callback` is a Route Handler (accepting both `POST` and `GET` callbacks from ICICI) that verifies the cryptographic signature/AES decryption + S2S status check, checks `Transaction Amount === booking.total_amount_inr` and `ReferenceNo === booking.booking_code`, idempotently updates `PAID`, and responds with **HTTP `303 See Other`** to `/booking/confirmation/[access_token]` (switching `POST → GET` cleanly for both `PAID` and `FAILED` outcomes). Alert Sentry immediately on decryption/signature failures.
5. **Unguessable Confirmation Page, Status Polling, PDF Receipt & Recovery:**
   - `/booking/confirmation/[token]`, `GET /api/bookings/[token]/status`, and `GET /api/bookings/[token]/receipt.pdf` require `bookings.access_token` (never `booking_code` alone) to prevent enumeration of PII or QR codes.
   - `receipt.pdf` refuses generation (`403`/`400`) unless `payment_status === 'PAID'` and sets `Cache-Control: no-store`.
   - Confirmation emails attach an **itemized PDF receipt** (for school/corporate/defence reimbursement) alongside the QR pass.
   - If the visitor reaches `/booking/confirmation/[token]` while status is still `PENDING`, the UI polls `/api/bookings/[token]/status` (which triggers an on-demand ICICI status verification check).
   - `/booking/recover` (`POST /api/bookings/recover`, rate-limited + Turnstile-protected) lets visitors resend their confirmation email + PDF receipt using `booking_code` + matching `visitor_email` or `visitor_phone` (phone matches still deliver to the registered `visitor_email`). Always returns a generic `200 OK` without exposing `access_token` to prevent enumeration.
6. **Strict Single-Use Gate Validation (Anti-Screenshot Check):**
   - `GET /api/admin/gate/lookup?query=<qr_token|booking_code>` and `POST /api/admin/gate/checkin` (accessible to `['ADMIN', 'GATE_STAFF']`) resolve bookings directly by `qr_token` or `booking_code` without requiring the internal UUID.
   - Gate UI (`/admin/gate`) supports **camera QR scanning** AND manual `booking_code` lookup, and distinguishes network outages ("Retry Scan") from invalid tickets.
   - Check-in verifies: `payment_status === 'PAID'`, `visit_date === today (Asia/Kolkata)`, and `checked_in_at === null`.
   - If already scanned, returns `409 Conflict` displaying the exact `checked_in_at` timestamp (IST) and the `checked_in_by` staff member's name.
7. **Walk-In Counter Logging & Void/Refund Handling:**
   - Gate staff log physical counter sales via `POST /api/admin/gate/walkin` (`source = 'WALK_IN'`, `payment_method = 'CASH' | 'GATE_UPI'`, `payment_status = 'PAID'`, `checked_in_at = now()`, `checked_in_by = staff.id`). Walk-in staff can view today's entries they logged on `/admin/gate` (to quote `booking_code` if a correction is needed), while `walkin_bypasses_online_cap = true` ensures physical gate operations are never blocked.
   - Only `ADMIN` can **void** a mistaken walk-in entry (`POST /api/admin/bookings/[id]/void` → `payment_status = 'VOIDED'`) or record an online **refund** (`POST /api/admin/bookings/[id]/refund` → `payment_status = 'REFUNDED'`). Both require `refund_or_void_reason`, stamp `refunded_or_voided_at` + `refunded_or_voided_by` (preserving `paid_at` for audit trails), and write to `audit_logs`.
8. **No Direct `/pay` Bypass:** The legacy `/booking.php` → `/pay.php` unvalidated GET fallback (which defaulted to `1` ticket / `₹100`) is completely removed.

---

## 6. Admin Dashboard & Analytics Architecture

The `/admin` dashboard separates **transactional museum metrics** (from PostgreSQL, anchored to **`Asia/Kolkata` (IST)** day boundaries) from **website traffic analytics** (from the analytics provider).

### 6.1 Operational Metrics (PostgreSQL)
Queried directly via `GET /api/admin/metrics?date=YYYY-MM-DD` (interpreted as `00:00:00` to `23:59:59 IST`):
- **Earned Today (`₹`):** Net revenue = `SUM(total_amount_inr)` where `payment_status = 'PAID'` and `paid_at` falls within today (IST), broken down by **Online (ICICI)** vs. **Walk-In (Cash / Gate UPI)**. `REFUNDED` and `VOIDED` totals are displayed separately so accounting sees both gross and net figures clearly.
- **Booked / Admitted Today (Tickets):** `SUM(quantity)` from `booking_items` joined with `bookings` where `payment_status = 'PAID'` and `visit_date` = today (IST), broken down by `ADULT`, `CHILD`, and `FOREIGN` (and `ONLINE` vs. `WALK_IN`).
- **Checked In Today:** Count of online `PAID` bookings for today where `checked_in_at IS NOT NULL` vs. total online `PAID` bookings for today.
- **Exhibit & Audio Popularity:** Top and least-engaged artifacts by `view_count` and `audio_play_count` (incremented via `POST /api/public/artifacts/[slug]/track`).
- **Pending Inquiries & Applications:** Count of `OPEN` contact/school inquiries and `NEW` career applications.
- **Scheduled End-of-Day Summary Email (8:30 PM IST):** Automated daily cron (`GET`/`POST /api/cron/daily-digest`, authenticated via `Authorization: Bearer <CRON_SECRET>`) emails `IN_CHARGE_REPORT_EMAIL` a concise digest: today's total visitors (Online + Walk-In), net `₹` collected by payment method, refunds/voids count, and tomorrow's pre-booked headcount.

### 6.2 Website Traffic & Exhibit Popularity (Analytics Tool)
- Embed a lightweight tracking snippet (**Plausible**, **PostHog**, or **GA4**) in the root public layout (`src/app/(public)/layout.tsx`), excluding `/admin/*` routes.
- Tracks: unique visitors, page views, visitor city/country, and top-viewed exhibits (`/collections/[slug]`).
- Surface summary widgets inside `/admin` via the provider's read-only API (or link directly to the analytics dashboard).

---

## 7. Media, Upload Limits & Security Hardening

1. **Image Optimization & Pre-Signed Uploads:**
   - Replace all unoptimized PNGs (including the 64 eager-loaded PNGs on `/collections.php`) with **WebP/AVIF** served via `next/image` and `loading="lazy"`.
   - Enforce `alt_text` at the database/CMS level so no image renders without accessibility text.
   - Rename raw AI-generated filenames (e.g., `Gemini_Generated_Image...png`) to clean semantic slugs.
   - **Direct S3/R2 Pre-Signed `PUT` Uploads:** Admin uploads for artifact images, gallery photos, event posters, downloads, and large MP3 audio guides (5–15 MB) request a short-lived pre-signed `PUT` URL from `POST /api/admin/uploads/presign` (restricted strictly to `STORAGE_PUBLIC_BUCKET`, an explicit `Content-Type` allowlist `image/webp | image/avif | image/jpeg | image/png | audio/mpeg | application/pdf`—blocking `image/svg+xml`—and max size bounds).
2. **Audio Guides:**
   - Store artifact MP3 files in object storage (`/audio/<slug>.mp3`) with `Accept-Ranges: bytes` support so visitors can scrub and use `0.75x`, `1x`, `1.5x`, and `2x` playback speeds cleanly.
3. **Career Resumes, Inquiries & Anti-Spam Hardening:**
   - All public `POST` endpoints (`/api/bookings`, `/api/bookings/recover`, `/api/inquiries`, `/api/careers/apply`) enforce **rate limiting** + **Cloudflare Turnstile** verification to block bot floods.
   - `POST /api/public/artifacts/[slug]/track` enforces generous per-IP DoS throttling (e.g., 30 events/min/IP so museum Wi-Fi groups aren't blocked), validates `Sec-Fetch-Site: same-origin`, and ignores known crawler/bot user agents; the client also deduplicates views/plays per session via `sessionStorage`.
   - On `/api/careers/apply`, validate file **magic bytes** (`%PDF`, `PK\x03\x04` DOCX, `\xD0\xCF\x11\xE0` DOC), enforce a **3 MB max size** (comfortably under 4.5 MB serverless limits), rename files to random **UUIDs**, and store them in the **private** `STORAGE_PRIVATE_BUCKET` (`/admin/careers` generates short-lived pre-signed download URLs for authorized `ADMIN` users only; if DB persistence fails post-upload, delete the uploaded object).
   - **CSV Formula Injection Protection:** `GET /api/admin/bookings/export` escapes any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading `'` so exported spreadsheets are safe in Excel.
4. **XSS & HTTP Security Headers:**
   - Sanitize `artifacts.history_markdown` (e.g., `rehype-sanitize`) before rendering HTML.
   - Enforce `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and a strict `Content-Security-Policy` with `form-action 'self' <ICICI_GATEWAY_URL origin>` (so ICICI checkout form POSTs are never blocked), `frame-src` (`youtube-nocookie.com`, `google.com`, `challenges.cloudflare.com`), CDN, and analytics.

---

## 8. Complete Route Map, Legacy Redirects & API Contract

### 8.1 Public Routes (`src/app/(public)/`)

| New Route | Replaces Legacy Route | Key Features & Fixes |
|-----------|-----------------------|----------------------|
| `/` | `/index.php` | Unified header/footer, proper `"Book Tickets"` CTA (replaces `"click"`), live timings from `site_settings`, 4 category cards deep-linking to `/collections?category=...`, retained **Google Reviews** block, removed broken chatbot icon (``), fixed SEO `canonical`/`og:url`/`og:image`, verified social links. |
| `/about` | `/about.php` | Complete institutional history (replaces truncated copy), functional unified navbar/footer. |
| `/collections` | `/collections.php` | Paginated / lazy-loaded grid of 64+ artifacts, instant search + `?category=` filter tabs (`Ships & Submarines`, `Weapons`, `Uniforms`, `Models`). |
| `/collections/[slug]` | `/collection-details.php?id=` | SEO-friendly slug URL, artifact image, sanitized historical narrative, MP3 Audio Guide (`Play`/`Stop`, `0.75x`–`2x`), and throttled view/audio-play popularity tracking. |
| `/gallery` | `/gallery.php` | Responsive photo grid with required `alt` text and accessible keyboard-navigable Lightbox modal. |
| `/book-ticket` | `/book-ticket.php`, `/booking.php`, `/pay.php` | Single unified booking flow: live `ticket_tiers` rates, guidelines, **visit date picker** (blocking closed days), **time-slot selector** (with race-safe capacity check), Turnstile check, and ICICI EasyPay checkout. |
| `/booking/confirmation/[token]` | *(New)* | Unguessable `access_token` URL displaying booking status, QR code pass, and downloadable **itemized PDF receipt**. |
| `/booking/recover` | *(New)* | **Find / Resend Ticket** flow matching `booking_code` + email/phone (Turnstile + rate-limited). |
| `/privacy-policy`, `/terms`, `/refund-policy` | Inline modals on `/book-ticket.php` | Standalone, crawlable compliance pages required by Indian payment gateways (linked in footer). |
| `/events` | `/events.php` | Validated event dates (eliminates `30 November -0001`), separate Events & Announcements sections, auto-hiding expired notices, graceful empty state. |
| `/videos` | `/videos.php` | Clean YouTube embeds rendered from the `videos` table with validated 11-char video IDs. |
| `/downloads` | `/downloads.php` | Lists published brochures/circulars from DB, or hides/shows clean empty state without 404 hero images. |
| `/contact` | `/contact.php` | Address, Google Map, Phone/Email/WhatsApp, **plus** Web Contact & **School/Group Visit Inquiry Form**. |
| `/careers` | `/careers.php` | Role application form with magic-byte validated `.pdf/.doc/.docx` upload to private storage. |

### 8.2 Legacy `.php` `301` Redirects (SEO & Bookmark Preservation)
Configured in `next.config.ts` (and a lightweight route handler for dynamic artifact IDs):
- `/index.php` → `/` (`301`)
- `/about.php` → `/about` (`301`)
- `/collections.php` → `/collections` (`301`)
- `/collection-details.php?id=<legacy_id>` → lookup published `artifacts.legacy_id` → `/collections/[slug]` (`301`; fallback `/collections` if unknown or unpublished)
- `/gallery.php` → `/gallery` (`301`)
- `/book-ticket.php`, `/booking.php`, `/pay.php` → `/book-ticket` (`301`)
- `/videos.php` → `/videos` (`301`)
- `/events.php` → `/events` (`301`)
- `/downloads.php` → `/downloads` (`301`)
- `/contact.php` → `/contact` (`301`)
- `/careers.php` → `/careers` (`301`)

### 8.3 Protected Admin Routes (`src/app/admin/`)

| Route | Allowed Roles | Purpose |
|-------|---------------|---------|
| `/admin/login` | Public (unauthenticated) | Staff sign-in screen |
| `/admin` | `ADMIN`, `GATE_STAFF` | Today's operational KPIs (Earned today, Booked today, Checked-in today) + traffic summary |
| `/admin/gate` | `ADMIN`, `GATE_STAFF` | QR scanner / Booking ID lookup, strict single-use check-in, and **Log Walk-In Sale** (Cash / Gate UPI) |
| `/admin/bookings` | `ADMIN` | Searchable/filterable booking ledger, payment status, ICICI status re-check, refund/void actions, **From → To Date-Range CSV/Excel export** |
| `/admin/pricing` | `ADMIN` | Edit `ticket_tiers` (Adult, Child, Foreign) & visitor guidelines |
| `/admin/settings` | `ADMIN` | Edit `site_settings` (weekday/weekend timings, closed days, slot capacity, contact info, social URLs) |
| `/admin/collections` | `ADMIN` | CRUD artifacts, direct S3/R2 pre-signed uploads for optimized images & MP3 audio guides |
| `/admin/videos` | `ADMIN` | CRUD YouTube videos and homepage featured video selection |
| `/admin/events` | `ADMIN` | CRUD events & announcements with validated dates, Draft/Published status, and `expires_at` |
| `/admin/gallery` & `/admin/downloads` | `ADMIN` | Manage gallery photos (`alt_text` enforced) & downloadable PDFs |
| `/admin/inquiries` & `/admin/careers` | `ADMIN` | Review school/group visit inquiries and job applications (pre-signed resume download) |
| `/admin/users` | `ADMIN` | Create/deactivate `ADMIN` and `GATE_STAFF` accounts and reset staff passwords |

### 8.4 Core API Endpoints (`/api/`)

- **Auth:** `POST /api/auth/login` | `POST /api/auth/logout` | `GET /api/auth/me`
- **Public:**
  - `GET /api/public/bootstrap` (cached public settings, timings, ticket tiers)
  - `GET /api/public/availability?date=YYYY-MM-DD` (`no-store`; live slot open/closed status & remaining seat counts for selected IST date)
  - `GET /api/public/collections` (paginated, searchable, category-filtered)
  - `POST /api/public/artifacts/[slug]/track` (rate-limited, bot-filtered `view_count` / `audio_play_count`)
  - `POST /api/bookings` (Turnstile + distributed rate-limited; validates closed days, advance horizon, slot cutoff & advisory-locked capacity; returns `{ accessToken, bookingCode, checkout: { method, actionUrl, fields? } }`)
  - `GET /api/bookings/[token]/status` (returns booking status; triggers on-demand ICICI verify if `PENDING`)
  - `GET /api/bookings/[token]/receipt.pdf` (`no-store`; streams itemized PDF receipt authorized by `access_token` when `PAID`)
  - `POST /api/bookings/recover` (Turnstile + rate-limited; matches `booking_code` + email/phone to resend confirmation)
  - `GET/POST /api/payments/icici/callback` (verifies & finalizes `PENDING` or `EXPIRED` → `PAID`; responds with `303 See Other` to `/booking/confirmation/[token]`)
  - `POST /api/inquiries` (Turnstile + rate-limited; general & school/group visit inquiries with future/non-closed date check + email confirmation/notification)
  - `POST /api/careers/apply` (Turnstile + rate-limited; magic-byte validated 3 MB max resume upload + email acknowledgment)
- **Gate (`ADMIN`, `GATE_STAFF`):**
  - `GET /api/admin/gate/lookup?query=<qr_token|booking_code>`
  - `POST /api/admin/gate/checkin` (accepts `{ qr_token }` or `{ booking_code }`)
  - `POST /api/admin/gate/walkin`
  - `GET /api/admin/gate/recent-walkins` (today's walk-in sales logged by current staff / gate)
- **Admin (`ADMIN` only):**
  - `GET /api/admin/metrics` | `GET /api/admin/bookings` | `GET /api/admin/bookings/export` (IST date-range CSV with formula-injection escaping)
  - `POST /api/admin/bookings/[id]/reconcile` (manual ICICI status check)
  - `POST /api/admin/bookings/[id]/refund` | `POST /api/admin/bookings/[id]/void`
  - `POST /api/admin/uploads/presign` (pre-signed S3/R2 `PUT` URLs for media/MP3s)
  - `PUT /api/admin/pricing` | `PUT /api/admin/settings`
  - `CRUD /api/admin/artifacts`, `/api/admin/videos`, `/api/admin/events`, `/api/admin/gallery`, `/api/admin/downloads`
  - `GET/PATCH /api/admin/inquiries` | `GET/PATCH /api/admin/careers` | `GET /api/admin/careers/[id]/resume` (returns `{ url, expiresInSeconds: 60 }`)
  - `GET/POST/PATCH /api/admin/users` (enforces non-self-lockout / last-admin protection)
- **Cron (`Authorization: Bearer <CRON_SECRET>`, timing-safe check; supports `GET` & `POST`):**
  - `/api/cron/expire-bookings` (runs every 10 min; verifies ICICI status before marking `EXPIRED`)
  - `/api/cron/daily-digest` (runs at `20:30 IST`; emails daily brief to `IN_CHARGE_REPORT_EMAIL`)

---

## 9. Audit Defect Resolution Matrix

| Legacy Issue (from Audit) | Root Cause | Resolution in New Build |
|---------------------------|------------|-------------------------|
| Price mismatch (`₹80/₹40` vs `₹50/₹25`) | Hardcoded in two separate `.php` files | Single `ticket_tiers` table queried by both `/book-ticket` and `POST /api/bookings` |
| Timings conflict (`Open Daily` vs `monday is off`) | Static homepage text vs ad-hoc event entry | Single `site_settings` record for hours & closed days |
| `30 November -0001` on `/events.php` | Unvalidated PHP `date()` on empty/zero value | Strict `DATE` schema + Zod validation + `expires_at` auto-hide |
| `collections.php` >10s timeout | 64 unoptimized PNGs loaded eagerly | WebP/AVIF conversion, `loading="lazy"`, pagination (12–16 per page) |
| 404 `/hero2.png` & `/hero-events.png` | Missing image files on host | Unified layout assets managed via Next.js/CDN |
| Malformed YouTube embed (`?si=...?rel=0`) | Raw embed strings pasted into PHP | `videos` table storing validated 11-char `youtube_video_id` |
| Inconsistent navbars & dead `☰` / `#` links | Copy-pasted per-page HTML headers/footers | Shared `<Header />` and `<Footer />` components |
| Accessibility gaps (`alt`, `<button>`, `aria-label`) | Non-semantic `<div>`/`<span>` click handlers | Semantic HTML, required `alt_text` in DB, accessible modal/drawer |
| SEO `canonical` / `og:url` wrong domain & `.php` links | Hardcoded `indiannavalmuseumkochi.in` | Dynamic `metadataBase: https://www.indiannavalmaritimemuseum.com` + `301` redirects from all legacy `.php` routes |

---

## 10. Environment Variables & Deployment Checklist

### Required Environment Variables (`.env`)
```env
# App
NEXT_PUBLIC_SITE_URL="https://www.indiannavalmaritimemuseum.com"

# Database (Pooled runtime + Direct for Prisma migrations)
DATABASE_URL="postgresql://user:pass@pooler-host:5432/inmm_db?sslmode=require"
DIRECT_URL="postgresql://user:pass@direct-host:5432/inmm_db?sslmode=require"

# Auth & Cron Security
SESSION_SECRET="<32+ byte random hex>"
CRON_SECRET="<32+ byte random hex>"

# ICICI EasyPay (Server-only)
ICICI_MERCHANT_ID=""
ICICI_SUB_MERCHANT_ID=""
ICICI_AES_KEY=""
ICICI_RETURN_URL="https://www.indiannavalmaritimemuseum.com/api/payments/icici/callback"
ICICI_GATEWAY_URL=""
ICICI_STATUS_VERIFY_URL=""

# Object Storage (S3 / R2 — separate public & private buckets)
STORAGE_ENDPOINT=""
STORAGE_PUBLIC_BUCKET="inmm-public-media"
STORAGE_PRIVATE_BUCKET="inmm-private-resumes"
STORAGE_ACCESS_KEY=""
STORAGE_SECRET_KEY=""
STORAGE_PUBLIC_CDN_URL=""

# Email, Rate Limiting, Bot Protection, Monitoring & Analytics
RESEND_API_KEY=""
EMAIL_FROM="tickets@indiannavalmaritimemuseum.com"
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""
NEXT_PUBLIC_TURNSTILE_SITE_KEY=""
TURNSTILE_SECRET_KEY=""
SENTRY_DSN=""
IN_CHARGE_REPORT_EMAIL="indiannavymuseum@gmail.com"
NEXT_PUBLIC_ANALYTICS_ID=""
```

### Production Operations & Pre-Launch Verification Checklist
- [ ] **Email DNS:** Configure **SPF, DKIM, and DMARC** records on `indiannavalmaritimemuseum.com` so QR ticket emails and PDF receipts do not land in spam.
- [ ] **Database Backups:** Enable automated daily PostgreSQL snapshots and Point-in-Time Recovery (PITR).
- [ ] **Scheduled Jobs:** Configure authenticated cron triggers (`Authorization: Bearer <CRON_SECRET>`) for (1) `/api/cron/expire-bookings` (every 10 min) and (2) `/api/cron/daily-digest` (`20:30 IST`).
- [ ] **Error Alerting:** Verify Sentry alerts on ICICI callback decryption failures, late `EXPIRED → PAID` recoveries, and email delivery errors.
- [ ] **Legacy Redirects:** Verify `301` redirects for all legacy `.php` routes including `/collection-details.php?id=57`.
- [ ] Confirm official ticket prices (`₹80/₹40/₹200` vs `₹50/₹25/₹200`) and Monday schedule with museum In-Charge before seeding `ticket_tiers` and `site_settings`.
- [ ] Test ICICI EasyPay end-to-end in UAT/sandbox mode (success, failure, user cancellation, duplicate callback, late callback after expiry, and `/booking/recover`).
- [ ] Seed initial `ADMIN` account and at least one `GATE_STAFF` account; verify `/admin` redirects unauthenticated requests to `/admin/login` and test `npm run admin:reset-password`.
- [ ] Migrate all 64 artifacts (preserving `legacy_id`) and MP3 audio guides to Object Storage + PostgreSQL.
- [ ] Run Lighthouse accessibility & performance audit on `/` and `/collections` (target ≥ 90 score).
