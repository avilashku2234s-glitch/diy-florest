# Security Architecture — DIY Florest

This document outlines how **DIY Florest** protects API credentials, payment verification, customer privacy, admin access, and referral commission integrity.

## 1. Where Secrets Are Stored

All private credentials live **exclusively** in server-side environment variables (never in React components, client JS bundles, browser storage, database tables, or `NEXT_PUBLIC_*` variables):

- `AUTH_SECRET` — Signing & AES-256-GCM encryption key for payout destinations (32+ bytes hex).
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`
- `SHIPROCKET_EMAIL` / `SHIPROCKET_PASSWORD` / `SHIPROCKET_API_TOKEN`
- `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` / `DATABASE_URL`
- `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID`

The module `src/lib/server/env.ts` imports `server-only`, guaranteeing Next.js fails the build if any Client Component accidentally tries to import secrets.

## 2. Environment Variable Setup

- **Local Development**: Copy `.env.example` to `.env.local` and fill only test/sandbox values. `.env*` files (except `.env.example`) are ignored by `.gitignore`.
- **Testing / Staging**: Use separate test Razorpay keys (`rzp_test_*`) and a dedicated database.
- **Production**: Configure secrets in your hosting provider's encrypted secrets vault (Vercel Environment Variables, Cloud Run Secret Manager, Fly Secrets, etc.). Never reuse development credentials in production.

## 3. Authentication & Admin Access Management

- Passwords are hashed with Node's `crypto.scryptSync` + per-user 16-byte random salt and checked via `crypto.timingSafeEqual`.
- Sessions store only the `SHA-256` hash of a 32-byte cryptographically random token in the `sessions` table.
- Cookies are issued with `HttpOnly`, `SameSite=Lax`, and `Secure` (when `NODE_ENV=production` and `APP_URL` uses `https://`).
- Admin routes (`/admin/**`) enforce server-side `role === 'admin'` inside `src/app/admin/layout.tsx` and every `/api/admin/**` route calls `requireAdmin()`.
- Brute-force lockout locks an account for 15 minutes after 6 consecutive failed logins.

## 4. Payment & Webhook Security (Razorpay)

- Payment orders are created server-side via `POST /api/orders`.
- Checkout amounts, discounts, taxes, and shipping fees are always recomputed server-side from database product prices — client amounts are ignored.
- `POST /api/orders/verify` validates the HMAC-SHA256 signature (`razorpay_order_id|razorpay_payment_id`) with `RAZORPAY_KEY_SECRET` before marking any order `paid`.
- `POST /api/webhooks/razorpay` validates `x-razorpay-signature` against `RAZORPAY_WEBHOOK_SECRET`, verifies INR amount/order match, and deduplicates events via `payment_events(event_id UNIQUE)`.
- When Razorpay keys are absent, the store operates in clearly labeled **Development / Demo Mode**.

## 5. Rotating Compromised API Credentials

If any credential is ever suspected of exposure:
1. Immediately revoke/regenerate the key inside Razorpay, Shiprocket, Supabase, or Meta WhatsApp dashboard.
2. Update the secret in your hosting provider's encrypted environment settings and redeploy.
3. For `AUTH_SECRET` rotation: re-encrypt stored `referral_payout_requests.payout_destination_encrypted` rows or notify admins to process pending payout requests prior to rotating.
4. Inspect `audit_logs` and `referral_audit_logs` for unauthorized activity.

## 6. Suspected Security Breach Response

1. Rotate `AUTH_SECRET`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and admin passwords immediately.
2. Truncate the `sessions` table to invalidate every active session.
3. Pause referral payouts (`referral_settings.is_enabled = 0`).
4. Export and preserve `audit_logs`, `referral_audit_logs`, and `payment_events` for investigation.
5. Notify affected customers promptly if personal data was exposed.

## 7. Current Limitations Requiring Manual Configuration

- Local development uses **SQLite** (`data/diy-florest.db`). For multi-instance serverless production hosting, deploy the provided **Supabase PostgreSQL migrations** (`supabase/migrations/001_initial_schema.sql` and `002_rls_policies.sql`) and wire Supabase credentials.
- In-memory rate limiting resets on server restart; use Redis/Upstash or edge WAF rate limiting at production scale.
- Password reset email delivery requires connecting an SMTP/Resend provider in production.
- Payout transfers are recorded manually by admins with transaction references — never automated without an explicit verified payout integration.
