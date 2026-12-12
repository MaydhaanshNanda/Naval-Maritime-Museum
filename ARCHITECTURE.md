# System Architecture (`ARCHITECTURE.md`)

This document defines the runtime architecture, security boundaries, state machines, and data flows for the **Indian Naval Maritime Museum** platform.

---

## 1. Architectural Principles

1. **Single Source of Truth:** Ticket prices, timings, closed days, and exhibit data live exclusively in PostgreSQL. Public pages and `/admin` read from the same tables—eliminating pricing/schedule drift.
2. **Defense-in-Depth:** Client UI state never dictates pricing, payment status, or authorization. Every mutation validates input via Zod, enforces RBAC on the server, and recomputes totals from the database.
3. **Strict Separation of Concerns:**
   - **Transactional Metrics** (revenue, ticket counts, gate check-ins) are queried directly from PostgreSQL.
   - **Behavioral Web Analytics** (page views, visitor cities, referral sources) are handled by Plausible/GA4 on public routes only.

---

## 2. Application Boundaries (Next.js App Router)

```text
src/
├── app/
│   ├── (public)/        # Unauthenticated SSR/RSC routes; includes analytics snippet
│   ├── admin/           # Protected staff portal; excludes public analytics snippet
│   └── api/
│       ├── auth/        # Login, logout, current session
│       ├── public/      # Read-only public feeds & artifact view/audio tracking
│       ├── bookings/    # Checkout initiation, status polling, PDF receipt & recovery
│       ├── payments/    # ICICI EasyPay callback webhook
│       ├── inquiries/   # Contact & school/group visit submissions
│       ├── careers/     # Job applications + magic-byte validated resume upload
│       ├── admin/       # RBAC-protected CRUD, gate check-in, walk-in logging, CSV export
│       └── cron/        # Secret-header-protected scheduled jobs (GET/POST)
└── middleware.ts        # Edge route guard for /admin/*
```

---

## 3. Authentication & Role-Based Access Control (RBAC)

### 3.1 Session Model
- **Token Type:** HMAC-SHA256 signed JWT inside an `HttpOnly`, `Secure` (prod), `SameSite=Lax` cookie (`inmm_session`), 8-hour TTL.
- **Password Storage:** Argon2id hash (`users.password_hash`).
- **Brute-Force & Rate Limiting:** `/api/auth/login` and public `POST` endpoints enforce distributed sliding-window rate limiting via **Upstash Redis** (or PostgreSQL sliding-window fallback—never process-local `Map` in serverless deployments).

### 3.2 Two-Layer Enforcement & Self-Lockout Guard
1. **Edge Middleware (`src/middleware.ts`):** Intercepts `/admin/:path*` (excluding `/admin/login`). Verifies the signed `inmm_session` JWT using Edge-compatible Web Crypto (`jose` / `crypto.subtle`) with zero database calls; missing or invalid tokens trigger a `302` redirect to `/admin/login`.
2. **Node RSC & API Handler Guard (`requireRole(allowedRoles)`):** `src/app/admin/(protected)/layout.tsx` (leaving `/admin/login` outside `(protected)` to prevent redirect loops) and every `/api/admin/**` route handler re-verify the session signature **and** query PostgreSQL to confirm `user.is_active === true` and `user.role` in `['ADMIN']` or `['ADMIN', 'GATE_STAFF']`.
3. **Self-Lockout Prevention:** `PATCH /api/admin/users/[id]` forbids self-deactivation, self-demotion, and removing the last active `ADMIN`. A server-side CLI recovery script (`npm run admin:reset-password`) handles operator-level lockout recovery.

| Capability | `PUBLIC` | `GATE_STAFF` | `ADMIN` |
|------------|:--------:|:------------:|:-------:|
| View public museum pages & book tickets | Yes | Yes | Yes |
| View `/admin` today's summary | No | Yes | Yes |
| Scan QR / Gate check-in (`/admin/gate`) | No | Yes | Yes |
| Log walk-in Cash/UPI counter sales | No | Yes | Yes |
| View full booking ledger, refunds/voids & CSV export | No | No | Yes |
| Edit `ticket_tiers` & `site_settings` | No | No | Yes |
| Manage artifacts, audio, videos, events, gallery, downloads | No | No | Yes |
| View inquiries & download career resumes | No | No | Yes |
| Manage staff accounts (`users`) | No | No | Yes |

---

## 4. Booking & Payment State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /api/bookings (online, expires_at = +20m)
    [*] --> PAID: POST /api/admin/gate/walkin (walk-in Cash/UPI)
    PENDING --> PAID: ICICI callback or cron status verify
    PENDING --> FAILED: ICICI callback reports failure/cancel
    PENDING --> EXPIRED: Cron verify negative (now > expires_at)
    EXPIRED --> PAID: Late verified ICICI success callback
    PAID --> REFUNDED: Admin manual refund (online)
    PAID --> VOIDED: Admin voids mistaken walk-in entry
```

### Key Invariants
- **Race-Safe Slot Capacity Lock:** `POST /api/bookings` acquires `pg_advisory_xact_lock(hashtext(visit_date || ':' || time_slot))`, checks closed days, advance horizon, and past-slot cutoffs (IST), and verifies `slot.max_capacity - SUM(PAID + non-expired PENDING online tickets) >= requested_qty`. Walk-in sales bypass online caps by default (`walkin_bypasses_online_cap = true`).
- **Idempotency & `303` Redirect:** `/api/payments/icici/callback` is a Route Handler (handling cross-site `POST` from ICICI) that verifies cryptographic signature/AES decryption + amount/ref match, idempotently updates `PAID`, and responds with HTTP `303 See Other` to `/booking/confirmation/[access_token]`.
- **Anti-Screenshot Gate Check:** `qr_token` and `access_token` are 256-bit cryptographically random tokens (never derived from `booking_code`). Gate check-in succeeds **only** when `payment_status === 'PAID'`, `visit_date === today (IST)`, and `checked_in_at === null`.

---

## 5. Media, Caching & Security Pipeline

- **Caching & Revalidation:** Public pages (`/`, `/collections`, `/gallery`, `/events`, `/videos`, `/downloads`, `/book-ticket`) use Next.js cache tags (`settings`, `pricing`, `artifacts`, `gallery`, `videos`, `events`, `downloads`). Whenever an `ADMIN` mutates data via `/api/admin/*`, `revalidateTag()` purges stale cache immediately. Real-time slot availability (`GET /api/public/availability`) is always `Cache-Control: no-store`.
- **Image Optimization & Pre-Signed Uploads:** All exhibit and gallery images are stored as WebP/AVIF in the public bucket (`inmm-public-media`) behind a CDN and rendered via `next/image` with `loading="lazy"` and mandatory `alt_text`. Admin uploads for media and MP3s use direct S3/R2 pre-signed `PUT` URLs (`POST /api/admin/uploads/presign`) locked strictly to `STORAGE_PUBLIC_BUCKET` with an explicit `Content-Type` allowlist (`image/webp`, `image/avif`, `image/jpeg`, `image/png`, `audio/mpeg`, `application/pdf` — blocking `image/svg+xml`).
- **Audio Guides:** MP3 files served with `Accept-Ranges: bytes` so visitors can scrub and switch speeds (`0.75x`, `1x`, `1.5x`, `2x`).
- **Private Resume Storage:** Career uploads are capped at **3 MB**, validated by **magic bytes** (`%PDF`, `PK\x03\x04`, `\xD0\xCF\x11\xE0`), renamed to a random UUID, stored in the **private** bucket (`inmm-private-resumes`), and accessed only via 60-second pre-signed URLs generated for `ADMIN` users.
- **XSS, CSV Injection & Security Headers:** `artifacts.history_markdown` is sanitized server-side (`rehype-sanitize`); CSV exports escape formula prefixes (`=`, `+`, `-`, `@`); and HTTP responses enforce HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and strict CSP (`form-action 'self' <ICICI_GATEWAY_URL origin>`, `frame-src` for `youtube-nocookie.com`, `google.com`, `challenges.cloudflare.com`).
