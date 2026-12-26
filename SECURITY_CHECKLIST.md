# Production Security Checklist — DIY Florest

Complete and verify every item before deploying to live customers.

## Secrets & Bundles
- [x] Zero `NEXT_PUBLIC_` private secrets in codebase
- [x] `server-only` guard on `src/lib/server/env.ts` and database modules
- [x] `.env`, `.env.local`, `/data/*.db`, and `/storage/uploads/*` listed in `.gitignore`
- [x] Safe `.env.example` containing placeholder values only
- [ ] Verify production secrets are configured in hosting provider vault (not committed)
- [ ] Confirm Git history scan finds zero accidentally committed keys

## Authentication & Authorization
- [x] `scrypt` per-user salted password hashing + `timingSafeEqual`
- [x] Hashed server-side sessions with `HttpOnly`, `SameSite=Lax`, `Secure` (HTTPS prod)
- [x] Admin RBAC enforced server-side in `/admin/layout.tsx` and every `/api/admin/*` route
- [x] Brute-force failed login lockout + endpoint rate limiting
- [x] Audit logs recorded for login, registration, product/order/settings/referral changes
- [ ] Change initial `ADMIN_EMAIL` / `ADMIN_PASSWORD` to a strong unique credential

## Payments & Webhooks
- [x] Razorpay orders created strictly server-side from DB-computed totals
- [x] Timing-safe HMAC-SHA256 verification on `/api/orders/verify`
- [x] Dedicated webhook signature verification + `payment_events` idempotency guard
- [x] Demo payment mode clearly labeled and blocked when live keys are configured
- [ ] Configure live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`
- [ ] Confirm real webhook delivery succeeds against production HTTPS domain

## Database & RLS
- [x] Parameterized SQL queries throughout (SQL injection protection)
- [x] Foreign keys enabled (`PRAGMA foreign_keys = ON`)
- [x] `UNIQUE` constraint on `customer_referral_profiles.referral_code`
- [x] `UNIQUE` constraint on `referral_attributions.referred_user_id` (first valid wins)
- [x] `UNIQUE` constraint on `referral_commissions.order_item_id` (idempotent processing)
- [x] Production Supabase RLS policies written in `supabase/migrations/002_rls_policies.sql`
- [ ] Apply and verify Supabase migrations if switching from local SQLite to Supabase Postgres

## HTTP, Uploads & Referral Abuse Protection
- [x] CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS (prod)
- [x] Same-origin CSRF verification on mutating API routes
- [x] Magic-byte validation + size cap + safe UUID names for uploaded images (rejects SVG/HTML)
- [x] CSV export formula-injection sanitization
- [x] AES-256-GCM encryption for stored referral payout destinations
- [x] Self-referral blocked (user ID, email, normalized phone)
- [x] Suspicious shared shipping phone/address flagged as `under_review`
- [x] Cancelled/refunded orders automatically reverse commissions
