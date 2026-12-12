# Database Schema & Data Model (`DATABASE.md`)

**Engine:** PostgreSQL 15+  
**ORM:** Prisma  
**Timezone Convention:** Store all timestamps in `UTC` (`timestamptz`); convert to `Asia/Kolkata` (`IST`) for `visit_date` checks, daily revenue rollups, and gate validation.

---

## 1. Enums

```prisma
enum StaffRole {
  ADMIN
  GATE_STAFF
}

enum TierCode {
  ADULT
  CHILD
  FOREIGN
}

enum BookingSource {
  ONLINE
  WALK_IN
}

enum PaymentMethod {
  ICICI_EASYPAY
  CASH
  GATE_UPI
}

enum PaymentStatus {
  PENDING
  PAID
  FAILED
  EXPIRED
  REFUNDED
  VOIDED
}

enum ArtifactCategory {
  SHIPS_SUBMARINES
  WEAPONS
  UNIFORMS
  MODELS
}

enum EventType {
  EVENT
  ANNOUNCEMENT
}

enum PublishStatus {
  DRAFT
  PUBLISHED
}

enum InquiryType {
  GENERAL
  SCHOOL_GROUP
}

enum CareerStatus {
  NEW
  REVIEWED
  SHORTLISTED
  REJECTED
}

enum InquiryStatus {
  OPEN
  RESOLVED
}
```

---

## 2. Core Tables

### 2.1 `users` (Staff Accounts)
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `name` | `VARCHAR(120)` | NOT NULL | Displayed in gate check-in audit |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Login identifier |
| `password_hash` | `TEXT` | NOT NULL | Argon2id hash |
| `role` | `StaffRole` | NOT NULL | `ADMIN` or `GATE_STAFF` |
| `is_active` | `BOOLEAN` | DEFAULT `true` | Soft-disable without breaking audit FKs |
| `created_at` | `TIMESTAMPTZ` | DEFAULT `now()` | |

### 2.2 `site_settings` (Single Source of Truth Config)
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `key` | `VARCHAR(64)` | PK | e.g., `timings`, `booking_rules`, `contact`, `socials` |
| `value` | `JSONB` | NOT NULL | Structured config (see example below) |
| `updated_at` | `TIMESTAMPTZ` | DEFAULT `now()` | |

Example `booking_rules` value (`closed_weekdays` uses JS `getDay()` convention: `0 = Sunday … 6 = Saturday`, so `1` = Monday):
```json
{
  "closed_weekdays": [1],
  "closed_dates": ["2026-01-26", "2026-08-15"],
  "max_advance_booking_days": 60,
  "max_tickets_per_order": 20,
  "walkin_bypasses_online_cap": true,
  "weekday_slots": [
    { "code": "09:30-12:30", "start_time": "09:30", "end_time": "12:30", "cutoff_minutes": 30, "max_capacity": 150 },
    { "code": "12:30-15:30", "start_time": "12:30", "end_time": "15:30", "cutoff_minutes": 30, "max_capacity": 150 },
    { "code": "15:30-17:30", "start_time": "15:30", "end_time": "17:30", "cutoff_minutes": 30, "max_capacity": 150 }
  ],
  "weekend_slots": [
    { "code": "09:30-12:30", "start_time": "09:30", "end_time": "12:30", "cutoff_minutes": 30, "max_capacity": 200 },
    { "code": "12:30-15:30", "start_time": "12:30", "end_time": "15:30", "cutoff_minutes": 30, "max_capacity": 200 },
    { "code": "15:30-20:00", "start_time": "15:30", "end_time": "20:00", "cutoff_minutes": 30, "max_capacity": 200 }
  ]
}
```

### 2.3 `ticket_tiers`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK | |
| `code` | `TierCode` | UNIQUE, NOT NULL | `ADULT`, `CHILD`, `FOREIGN` |
| `label` | `VARCHAR(100)` | NOT NULL | e.g., `Children (Below 12 Years)` |
| `price_inr` | `INT` | NOT NULL, `>= 0` | Single source of truth for pricing |
| `description` | `TEXT` | | |
| `is_active` | `BOOLEAN` | DEFAULT `true` | |
| `sort_order` | `INT` | DEFAULT `0` | |

### 2.4 `bookings` & `booking_items`
| Column (`bookings`) | Type | Constraints | Notes |
|---------------------|------|-------------|-------|
| `id` | `UUID` | PK | |
| `booking_code` | `VARCHAR(32)` | UNIQUE, NOT NULL | Human-readable e.g. `INMM-20261211-X7K9Q2` |
| `access_token` | `VARCHAR(64)` | UNIQUE, NOT NULL | 64-char hex (`256-bit` random) for `/booking/confirmation/[token]` & PDF access |
| `qr_token` | `VARCHAR(128)` | UNIQUE, NOT NULL | 256-bit random hex or HMAC token; never derived from `booking_code` |
| `source` | `BookingSource` | NOT NULL | `ONLINE` or `WALK_IN` |
| `payment_method` | `PaymentMethod` | NOT NULL | `ICICI_EASYPAY`, `CASH`, or `GATE_UPI` |
| `visitor_name` | `VARCHAR(120)` | NOT NULL | `"Walk-In Visitor"` default for counter sales |
| `visitor_email` | `VARCHAR(255)` | NULLABLE | Required for `ONLINE` |
| `visitor_phone` | `VARCHAR(20)` | NULLABLE | Required for `ONLINE` |
| `visit_date` | `DATE` | NOT NULL | Museum visit date (IST) |
| `time_slot` | `VARCHAR(32)` | NOT NULL | e.g., `09:30-12:30` or `WALK_IN` |
| `total_amount_inr` | `INT` | NOT NULL | Computed server-side from `booking_items` |
| `payment_status` | `PaymentStatus` | NOT NULL | `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED`, `VOIDED` |
| `icici_txn_ref` | `VARCHAR(100)` | NULLABLE | Gateway transaction ID (partial unique index `WHERE icici_txn_ref IS NOT NULL`) |
| `refund_or_void_reason` | `TEXT` | NULLABLE | Mandatory explanation on `REFUNDED` or `VOIDED` |
| `refunded_or_voided_at` | `TIMESTAMPTZ` | NULLABLE | Preserves `paid_at` for accounting audits |
| `refunded_or_voided_by` | `UUID` | FK → `users.id`, NULLABLE | Admin who processed refund/void |
| `expires_at` | `TIMESTAMPTZ` | NULLABLE | `created_at + 20m` for `ONLINE` `PENDING` |
| `paid_at` | `TIMESTAMPTZ` | NULLABLE | |
| `checked_in_at` | `TIMESTAMPTZ` | NULLABLE | Stamped on gate scan (or immediately for `WALK_IN`) |
| `checked_in_by` | `UUID` | FK → `users.id`, NULLABLE | Staff member who scanned/logged entry |
| `created_at` | `TIMESTAMPTZ` | DEFAULT `now()` | |
| `updated_at` | `TIMESTAMPTZ` | `@updatedAt` | |

**`booking_items`:** `id` (UUID PK), `booking_id` (FK → `bookings.id` ON DELETE CASCADE), `tier_id` (FK → `ticket_tiers.id`), `quantity` (INT `> 0`), `unit_price_inr` (INT, snapshotted at booking time), `line_total_inr` (INT).

**Recommended Indexes on `bookings`:**
- `(visit_date, time_slot, payment_status)` — fast slot capacity checks and daily manifests
- `(payment_status, expires_at)` — fast stale `PENDING` cleanup cron
- `(paid_at)` — fast daily revenue rollups
- `UNIQUE (icici_txn_ref) WHERE icici_txn_ref IS NOT NULL` — prevents crediting one ICICI transaction to two bookings

---

## 3. Content, Operations & Audit Tables

- **`artifacts`:** `id` (UUID PK), `legacy_id` (INT UNIQUE NULLABLE for `.php?id=` 301 redirects), `slug` (UNIQUE), `title`, `category` (`ArtifactCategory`), `summary`, `history_markdown` (TEXT), `image_url`, `audio_url` (NULLABLE), `view_count` (INT default `0`), `audio_play_count` (INT default `0`), `sort_order` (INT), `is_published` (BOOLEAN), `created_at`, `updated_at` (`@updatedAt`).
- **`videos`:** `id` (UUID PK), `title`, `youtube_video_id` (CHAR(11), validated), `caption`, `is_featured_home` (BOOLEAN), `sort_order` (INT), `is_published` (BOOLEAN), `created_at`.
- **`events`:** `id` (UUID PK), `title`, `type` (`EventType`), `event_date` (DATE NULLABLE), `status` (`PublishStatus` default `DRAFT`), `expires_at` (TIMESTAMPTZ NULLABLE), `description`, `poster_url` (NULLABLE), `created_at`, `updated_at` (`@updatedAt`).
- **`gallery_items`:** `id` (UUID PK), `title`, `alt_text` (NOT NULL), `image_url`, `category`, `sort_order`, `is_published`.
- **`downloads`:** `id` (UUID PK), `title`, `description`, `file_url`, `file_size_bytes`, `is_published`, `created_at`.
- **`career_applications`:** `id` (UUID PK), `full_name`, `email`, `phone`, `position`, `resume_key` (private S3/R2 object key), `message`, `status` (`CareerStatus` default `NEW`), `created_at`, `updated_at` (`@updatedAt`).
- **`contact_inquiries`:** `id` (UUID PK), `inquiry_type` (`InquiryType`), `name`, `email`, `phone`, `institution_name` (NULLABLE), `group_size` (INT NULLABLE), `preferred_date` (DATE NULLABLE), `message`, `status` (`InquiryStatus` default `OPEN`), `created_at`, `updated_at` (`@updatedAt`).
- **`audit_logs`:** `id` (UUID PK), `actor_id` (FK → `users.id`), `action` (`VARCHAR(64)`), `entity_type` (`VARCHAR(64)`), `entity_id` (`VARCHAR(64)`), `metadata` (`JSONB`), `created_at`.

### 3.1 Additional Recommended Indexes
- `artifacts(category, is_published, sort_order)` — fast filtered catalog pagination.
- `events(status, expires_at, event_date)` — fast active events/announcements queries.
