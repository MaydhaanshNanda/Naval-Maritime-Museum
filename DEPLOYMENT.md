# Production Deployment & Operations Runbook (`DEPLOYMENT.md`)

---

## 1. Environment Variables (`.env`)

```env
# App
NEXT_PUBLIC_SITE_URL="https://www.indiannavalmaritimemuseum.com"

# Database (Pooled runtime + Direct for Prisma migrations)
DATABASE_URL="postgresql://user:password@pooler-host:5432/inmm_prod?sslmode=require"
DIRECT_URL="postgresql://user:password@direct-host:5432/inmm_prod?sslmode=require"

# Auth & Cron
SESSION_SECRET="<64-char random hex>"
CRON_SECRET="<64-char random hex>"

# ICICI Bank EasyPay (Server-only — NEVER expose to client)
ICICI_MERCHANT_ID=""
ICICI_SUB_MERCHANT_ID=""
ICICI_AES_KEY=""
ICICI_GATEWAY_URL=""
ICICI_STATUS_VERIFY_URL=""
ICICI_RETURN_URL="https://www.indiannavalmaritimemuseum.com/api/payments/icici/callback"

# Object Storage (Cloudflare R2 / AWS S3)
STORAGE_ENDPOINT=""
STORAGE_PUBLIC_BUCKET="inmm-public-media"
STORAGE_PRIVATE_BUCKET="inmm-private-resumes"
STORAGE_ACCESS_KEY=""
STORAGE_SECRET_KEY=""
STORAGE_PUBLIC_CDN_URL="https://cdn.indiannavalmaritimemuseum.com"

# Anti-Spam, Rate Limiting, Email & Monitoring
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""
NEXT_PUBLIC_TURNSTILE_SITE_KEY=""
TURNSTILE_SECRET_KEY=""
RESEND_API_KEY=""
EMAIL_FROM="tickets@indiannavalmaritimemuseum.com"
IN_CHARGE_REPORT_EMAIL="indiannavymuseum@gmail.com"
SENTRY_DSN=""
NEXT_PUBLIC_ANALYTICS_ID=""
```

---

## 2. DNS & Email Deliverability

1. **Domain & SSL:** Point `www.indiannavalmaritimemuseum.com` and apex `indiannavalmaritimemuseum.com` (301 redirect to `www`) with strict TLS 1.2+.
2. **Canonical SEO:** Ensure `metadataBase` is `https://www.indiannavalmaritimemuseum.com` (fixing the legacy `indiannavalmuseumkochi.in` canonical bug).
3. **Email Authentication (Resend / SMTP):** Configure **SPF**, **DKIM**, and **DMARC** (`p=quarantine` or `p=none` initially) TXT records on `indiannavalmaritimemuseum.com` so QR ticket passes, PDF receipts, and daily digests do not land in spam.

---

## 3. Object Storage Bucket Policies

- **Public Bucket (`inmm-public-media`):** Read-only public access via CDN for exhibit WebP/AVIF images, MP3 audio guides (with `Accept-Ranges` enabled), gallery photos, event posters, and public PDF downloads.
- **Private Bucket (`inmm-private-resumes`):** **Block all public access.** Only the backend service account may `PutObject` (UUID-named resumes) and generate 60-second `GetObject` pre-signed URLs for authenticated `ADMIN` users.

---

## 4. Database Backups, Monitoring & Cron Jobs

- **PostgreSQL Backups:** Enable automated **daily snapshots** (minimum 14–30 day retention) and **Point-in-Time Recovery (PITR)**.
- **Sentry Alerting:** Configure immediate email/Slack alerts on:
  - ICICI EasyPay callback decryption/signature errors
  - Confirmation email or PDF generation failures
  - Unhandled `5xx` errors on `/api/bookings` or `/api/admin/gate/*`
- **Cron Schedules:** (Endpoints support `GET` and `POST` with timing-safe `Bearer $CRON_SECRET`)
  - `*/10 * * * *` → `/api/cron/expire-bookings` (verifies ICICI status before marking `EXPIRED`)
  - `0 15 * * *` (UTC, i.e., **8:30 PM IST**) → `/api/cron/daily-digest` (idempotent per IST day via `last_digest_sent_ist_date`)

---

## 5. Pre-Launch Cutover Checklist

- [ ] **Staff Sign-Off on Initial Data:** Confirm official ticket tariffs (`₹80/₹40/₹200` vs `₹50/₹25/₹200`) and Monday operating status before running `prisma db seed`.
- [ ] **Data Migration:** Migrate all 64 artifacts (converting PNGs to WebP/AVIF), MP3 audio guides, and clean gallery images (with `alt_text`) into PostgreSQL and `inmm-public-media`.
- [ ] **ICICI EasyPay UAT Verification:** Test full checkout, payment failure, browser drop-off + `/booking/recover`, duplicate callback idempotency, and PDF receipt download.
- [ ] **RBAC Verification:** Seed one `ADMIN` (In-Charge) and one `GATE_STAFF` account; verify `GATE_STAFF` receives `403` on `/api/admin/pricing` and `/admin` redirects unauthenticated users to `/admin/login`.
- [ ] **Gate Scan Test:** Verify QR check-in marks `PAID` ticket for today as checked in, and a second scan of the same QR returns `409 Conflict` with prior scan timestamp & staff name.
- [ ] **Compliance Routes:** Verify `/privacy-policy`, `/terms`, and `/refund-policy` are live, crawlable (`200 OK`), and linked in the footer for ICICI EasyPay compliance.
- [ ] **Performance & Accessibility:** Run Lighthouse on `/` and `/collections` (target ≥ 90 Performance and ≥ 95 Accessibility).
