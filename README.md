# DIY Florest — Handmade Pipe Cleaner Crafts & Creative Gifts E-Commerce

A complete, responsive, production-oriented e-commerce storefront, customer referral & commission engine, custom order studio, and protected admin console built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **SQLite** (`better-sqlite3`, zero-config local persistence), and **Supabase PostgreSQL RLS migrations**.

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template:
   ```bash
   cp .env.example .env.local
   ```
   Set a strong `AUTH_SECRET` (`openssl rand -hex 32`), `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Bootstrap your admin account:
   ```bash
   npx tsx scripts/seed-admin.ts
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.
   - Storefront: `/`
   - Shop: `/shop`
   - Custom Orders: `/custom-order`
   - Track Order: `/track-order`
   - Account & Refer & Earn: `/account`
   - Admin Dashboard: `/admin` (protected; sign in with your bootstrapped admin credentials)

## Automated Tests

```bash
npx tsx --test tests/referrals-and-security.test.ts
```

## Integrations

- **Razorpay**: Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `.env.local` or your hosting vault. Without credentials, checkout runs in clearly labeled **Development / Demo Payment Mode**.
- **Shiprocket**: Configure `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` (or `SHIPROCKET_API_TOKEN`), and `SHIPROCKET_PICKUP_PINCODE`. Without credentials, shipping uses the configurable India PIN-code demo estimator.
- **WhatsApp Business**: Add your WhatsApp number in **Admin → Store & Operations → Store Settings** to enable the floating WhatsApp enquiry button. Configure `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` for automated server-side order updates.
- **Supabase Migration**: Production PostgreSQL schema and strict Row Level Security (RLS) policies are included under `supabase/migrations/001_initial_schema.sql` and `supabase/migrations/002_rls_policies.sql`.

## Security

Read [SECURITY.md](./SECURITY.md) and review [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) before going live.
