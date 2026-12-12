# Indian Naval Maritime Museum — Fort Kochi

Modern, full-stack web platform for the **Indian Naval Maritime Museum (Fort Kochi, Kerala)**, built to replace the legacy PHP site with a unified, database-driven visitor experience and a role-based staff/admin back office.

---

## Documentation Index

| Document | Purpose |
|----------|---------|
| [Muesuem-Site-Audit.md](Muesuem-Site-Audit.md) | Live-site technical & UX audit of the legacy PHP website |
| [SPEC.md](SPEC.md) | Master functional & technical specification, audit defect resolution, and feature scope |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System boundaries, RBAC auth model, ICICI EasyPay state machine, caching, and media pipeline |
| [DATABASE.md](DATABASE.md) | PostgreSQL & Prisma schema, enums, indexes, lifecycle rules, and reporting queries |
| [API.md](API.md) | Complete HTTP API contract (public, auth, payment callback, and admin/gate endpoints) |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production runbook: DNS (SPF/DKIM/DMARC), ICICI EasyPay cutover, cron jobs, backups, and Sentry |

---

## Core Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS (`Cinzel` headings, `Manrope` body)
- **Database & ORM:** PostgreSQL + Prisma
- **Validation:** Zod
- **Auth:** `HttpOnly` signed session cookies + Argon2id password hashing (`ADMIN`, `GATE_STAFF`)
- **Payments:** ICICI Bank EasyPay (AES-encrypted redirect + verified callback)
- **Storage:** S3-compatible Object Storage (Cloudflare R2 / AWS S3) for WebP/AVIF images, MP3 audio guides, and private career resumes
- **Bot Protection & Ops:** Cloudflare Turnstile, Sentry, Resend/SMTP + PDFKit, Plausible/GA4

---

## Planned Repository Structure

```text
├── prisma/
│   ├── schema.prisma          # PostgreSQL models & enums
│   └── seed.ts                # Initial ticket_tiers, site_settings, ADMIN & GATE_STAFF accounts
├── scripts/
│   └── reset-admin-password.ts # Operator CLI password recovery (npm run admin:reset-password)
├── src/
│   ├── app/
│   │   ├── (public)/          # Public museum routes (/, /collections, /book-ticket, /contact, etc.)
│   │   ├── admin/             # Protected staff & In-Charge portal (/admin/login, /admin/gate, etc.)
│   │   └── api/               # Route handlers (/api/auth/*, /api/bookings/*, /api/admin/*, /api/cron/*)
│   ├── components/            # Shared Header, Footer, AudioPlayer, Lightbox, TurnstileWidget
│   ├── lib/
│   │   ├── auth.ts            # Session signing/verification & requireRole() guards
│   │   ├── db.ts              # Prisma client singleton
│   │   ├── icici.ts           # ICICI EasyPay AES encryption/decryption & S2S status verification
│   │   ├── pdf.ts             # Itemized QR pass & PDF receipt generator
│   │   ├── storage.ts         # S3/R2 pre-signed upload, magic-byte check & private resume URLs
│   │   └── validators.ts      # Shared Zod schemas
│   └── middleware.ts          # Route guard for /admin/*
├── .env.example               # Required environment variables template
├── Muesuem-Site-Audit.md
├── SPEC.md
├── ARCHITECTURE.md
├── DATABASE.md
├── API.md
└── DEPLOYMENT.md
```

---

## Local Development Setup

### 1. Prerequisites
- Node.js `>= 20.x`
- PostgreSQL `>= 15.x`
- S3-compatible bucket (local MinIO, Cloudflare R2, or AWS S3)

### 2. Environment Configuration
Copy `.env.example` to `.env.local` and populate all required secrets (see [DEPLOYMENT.md](DEPLOYMENT.md) for the full variable reference):

```bash
cp .env.example .env.local
```

### 3. Install, Migrate & Seed
```bash
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

The application will be available at `http://localhost:3000`, with the staff portal at `http://localhost:3000/admin/login`.

---

## Scheduled Background Jobs
1. **Stale `PENDING` Booking Cleanup** (`*/10 * * * *`): Queries ICICI status verify, then marks abandoned online checkouts older than 20 minutes as `EXPIRED` so slot capacity is released.
2. **In-Charge End-of-Day Digest** (`0 15 * * *` UTC / `20:30 IST`): Emails the museum In-Charge daily visitor totals (online + walk-in), revenue breakdown, and tomorrow's pre-booked headcount.
