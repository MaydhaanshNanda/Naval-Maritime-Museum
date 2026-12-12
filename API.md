# API Contract (`API.md`)

All endpoints return JSON (`Content-Type: application/json`) unless noted (redirects/CSV/PDF). Errors follow a uniform structure:

```json
{
  "error": {
    "code": "SLOT_FULL",
    "message": "Selected time slot has insufficient capacity."
  }
}
```

---

## 1. Authentication Endpoints (`/api/auth`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/login` | Public (Rate-limited) | Verifies `{ email, password }`, sets `HttpOnly` `inmm_session` cookie, returns `{ user: { id, name, role } }` |
| `POST` | `/api/auth/logout` | Authenticated | Clears `inmm_session` cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns current staff user or `401 Unauthorized` |

---

## 2. Public & Visitor Endpoints (`/api/public`, `/api/bookings`, `/api/payments`)

| Method | Path | Protection | Description |
|--------|------|------------|-------------|
| `GET` | `/api/public/bootstrap` | Cached | Returns active `ticket_tiers`, `site_settings` (timings, closed days, slots), and non-expired `PUBLISHED` announcements |
| `GET` | `/api/public/availability?date=YYYY-MM-DD` | `no-store` | Returns `{ isClosed, reason?, slots: [{ code, startTime, endTime, remainingCapacity, isAvailable }] }` for the requested IST date |
| `GET` | `/api/public/collections` | Cached | Query params: `q`, `category`, `page`, `limit` (default `12`). Returns paginated published artifacts + total count |
| `POST` | `/api/public/artifacts/[slug]/track` | Distributed rate-limit + Same-origin | Body: `{ event: "view" | "audio_play" }`. Bot-filtered; atomically increments `view_count` or `audio_play_count` |
| `POST` | `/api/bookings` | Turnstile + Distributed rate-limit | Validates closed days, advance horizon, slot cutoff & advisory-locked capacity; verifies `expectedTotalInr` (`409` on change); creates `PENDING` booking (`expires_at = +20m`); returns `{ accessToken, bookingCode, checkout: { method, actionUrl, fields? } }` |
| `GET` | `/api/bookings/[token]/status` | `access_token` (`no-store`) | Returns booking status (`PENDING`/`PAID`/`FAILED`/`EXPIRED`); triggers on-demand ICICI verify if `PENDING` |
| `POST` | `/api/bookings/recover` | Turnstile + Distributed rate-limit | Body: `{ bookingCode, contact }` (email or phone). If matched & `PAID`, resends confirmation email + PDF receipt to `visitor_email`; always returns generic `200 OK` without exposing `access_token` |
| `GET` | `/api/bookings/[token]/receipt.pdf` | `access_token` + `PAID` (`no-store`) | Streams itemized PDF receipt (`application/pdf`, `attachment`) for `PAID` bookings only |
| `GET/POST` | `/api/payments/icici/callback` | Gateway Signature + S2S | Decrypts ICICI EasyPay response, verifies signature, amount & `booking_code`, idempotently marks `PENDING`/`EXPIRED` → `PAID`, sends email + responds `303` to `/booking/confirmation/[access_token]` |
| `POST` | `/api/inquiries` | Turnstile + Distributed rate-limit | Creates `GENERAL` or `SCHOOL_GROUP` inquiry (validates future non-closed `preferred_date` for groups) and sends acknowledgment/staff email |
| `POST` | `/api/careers/apply` | Turnstile + Distributed rate-limit | `multipart/form-data`. Validates magic bytes (`.pdf`, `.doc`, `.docx`, max **3 MB**), uploads UUID-renamed file to private bucket (with cleanup on DB failure), saves `career_applications` + emails confirmation |

---

## 3. Protected Admin & Gate Endpoints (`/api/admin`)

Every route below requires a valid `inmm_session` cookie. Role requirements are noted per endpoint.

### 3.1 Gate Operations (`ADMIN` & `GATE_STAFF`)
- **`GET /api/admin/gate/lookup?query=<qr_token|booking_code>`**
  - Resolves a booking directly by `qr_token` or `booking_code` without requiring internal UUIDs.
- **`POST /api/admin/gate/checkin`**
  - Body: `{ qr_token }` or `{ booking_code }`.
  - **Validations:**
    - `payment_status !== 'PAID'` → `400 Bad Request`
    - `visit_date !== today (IST)` → `400 Bad Request` (with actual `visit_date` in message)
    - `checked_in_at !== null` → `409 Conflict` returning `{ checkedInAt, checkedInByName }` (anti-screenshot check)
  - On success: stamps `checked_in_at = now()`, `checked_in_by = session.user.id`, writes `audit_logs`, returns `200 OK` with visitor & tier summary.

- **`POST /api/admin/gate/walkin`**
  - Body: `{ paymentMethod: "CASH" | "GATE_UPI", items: [{ tierId, quantity }], visitorName? }`
  - Computes total from `ticket_tiers`, inserts `bookings` with `source = 'WALK_IN'`, `payment_status = 'PAID'`, `checked_in_at = now()`, `checked_in_by = session.user.id`.
- **`GET /api/admin/gate/recent-walkins`** — Returns today's walk-in sales logged at the gate so staff can quote `booking_code` if an `ADMIN` needs to void a mistake.

### 3.2 Dashboard & Reporting (`ADMIN` & `GATE_STAFF` summary; `ADMIN` for full ledger)
- **`GET /api/admin/metrics?date=YYYY-MM-DD`** (`ADMIN`, `GATE_STAFF` sees today's counts only)
  - Returns `{ earnedTodayInr: { online, walkInCash, walkInUpi, total, refunded, voided }, ticketsToday: { adult, child, foreign, total }, checkedInToday, pendingOnlineToday }`.
- **`GET /api/admin/bookings`** (`ADMIN`): Filterable by `from`, `to`, `status`, `source`, `q`.
- **`GET /api/admin/bookings/export?from=YYYY-MM-DD&to=YYYY-MM-DD`** (`ADMIN`): Streams `text/csv` accounting export (with formula-injection escaping) including booking code, date, source, payment method, ICICI txn ref, tier breakdown, status, refund/void metadata, and amount.
- **`POST /api/admin/bookings/[id]/reconcile`** (`ADMIN`): Queries ICICI EasyPay status verify API on demand.
- **`POST /api/admin/bookings/[id]/refund`** & **`POST /api/admin/bookings/[id]/void`** (`ADMIN`): Marks `PAID` booking as `REFUNDED` (online) or `VOIDED` (walk-in) with mandatory `refund_or_void_reason`, preserving `paid_at` and writing `audit_logs`.

### 3.3 CMS & Configuration (`ADMIN` only)
- **`POST /api/admin/uploads/presign`** — Issues short-lived S3/R2 pre-signed `PUT` URLs locked to `STORAGE_PUBLIC_BUCKET`, enforcing `Content-Type` allowlist (`image/webp`, `image/avif`, `image/jpeg`, `image/png`, `audio/mpeg`, `application/pdf`; blocks `image/svg+xml`) and max file size.
- `PUT /api/admin/pricing` — Update `ticket_tiers` prices/labels/active flags + purge `pricing` cache tag.
- `PUT /api/admin/settings` — Update `site_settings` (timings, closed days, weekday/weekend slots, contact/socials) + purge `settings` cache tag.
- `GET/POST/PUT/DELETE /api/admin/artifacts` — Manage artifacts, optimized images & MP3s + purge `artifacts` cache tag.
- `GET/POST/PUT/DELETE /api/admin/videos` — Manage YouTube videos (`youtube_video_id` validated) + purge `videos` cache tag.
- `GET/POST/PUT/DELETE /api/admin/events` — Manage events/announcements (`DRAFT`/`PUBLISHED`, `expires_at`) + purge `events` cache tag.
- `GET/POST/DELETE /api/admin/gallery` & `/api/admin/downloads` — Manage gallery items (`alt_text` required) and downloadable PDFs + purge `gallery` / `downloads` cache tags.
- `GET/PATCH /api/admin/inquiries` & `/api/admin/careers` — Update status; `GET /api/admin/careers/[id]/resume` returns `{ url, expiresInSeconds: 60 }` (pre-signed S3/R2 download URL, `Cache-Control: no-store`).
- `GET/POST/PATCH /api/admin/users` — Create/deactivate `ADMIN` and `GATE_STAFF` accounts and reset passwords (blocks self-deactivation, self-demotion, and disabling the last active `ADMIN`).

---

## 4. Scheduled Cron Endpoints (`/api/cron`)

Protected by timing-safe `Authorization: Bearer <CRON_SECRET>` check; supports both `GET` (Vercel Cron) and `POST`:
- `/api/cron/expire-bookings` — Queries ICICI status verify before marking stale `ONLINE` `PENDING` bookings (`expires_at < now()`) as `EXPIRED` (or finalizing `PAID` if payment succeeded).
- `/api/cron/daily-digest` — Triggered at `20:30 IST`; idempotent via `last_digest_sent_ist_date` in `site_settings` (sends at most once per IST day) to email `IN_CHARGE_REPORT_EMAIL` today's combined metrics, refunds/voids, and tomorrow's pre-booked headcount.
