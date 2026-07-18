# BrahmaVastra — Premium Indian Clothing E-commerce

A complete, self-hosted e-commerce platform: luxury storefront + role-based admin panel, built with **Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma**.

---

## 1. Quick start (5 minutes)

Requirements: **Node.js 18.17+** and npm.

```bash
npm install
cp .env.example .env        # then set SESSION_SECRET to any long random string
npm run setup               # = prisma db push + seed (creates SQLite dev.db)
npm run dev                 # http://localhost:3000
```

That's it. The seed creates 8 products with variants, categories, size charts, banners, coupons and reviews.

**Admin panel:** http://localhost:3000/admin
**Login:** `admin@brahmavastra.in` / `Brahma@2026`
⚠️ **Change this password before going live** (create a new admin in Prisma Studio: `npm run db:studio`, or update the hash).

**Test coupons:** `WELCOME10` (10% off first order), `FREESHIP` (free shipping over ₹1,499).

---

## 2. What's inside

### Storefront
- Homepage: hero carousel, new arrivals, best sellers, category grid, brand story, reviews, newsletter
- Shop with filters (category, size, colour, fit, price, on-sale, in-stock, new) + 6 sort options + pagination
- Product page: variant picker (colour × size) with live stock, low-stock badges, wishlist, pincode delivery checker, size chart in cm, FAQs, verified-purchase reviews, related products, schema.org Product JSON-LD
- Cart (localStorage) → checkout with **server-side re-pricing** (client prices are never trusted), coupons, GST breakdown, COD limits
- Guest checkout **and** customer accounts (orders, address book, profile, password)
- Order tracking timeline, self-serve cancellation (auto-restock), return/exchange requests
- Policies (shipping/returns/refund/cancellation/privacy/terms/FAQ/fabric-care), size guide, about, contact
- SEO: sitemap.xml, robots.txt, per-page metadata, OpenGraph, JSON-LD

### Admin panel (`/admin`)
- Role-based access — 7 roles (SUPER_ADMIN, ADMIN, MANAGER, INVENTORY, ORDERS, CONTENT, SUPPORT) with per-section permissions; sidebar adapts to role
- Dashboard: revenue/orders/AOV/new customers/awaiting-dispatch with date-range filter, low-stock alerts, pending-returns banner, CSV export
- Products: full CRUD, dynamic variant editor, duplicate, archive (soft delete), SEO fields
- Inventory: auditable stock adjustments with reasons + movement log
- Orders: status pipeline (12 states) with automatic customer notifications, courier/AWB/tracking-URL, restock on cancel/return, internal notes
- Returns workflow: approve → pickup scheduled → completed (restocks)
- Coupons: percent / fixed / free-shipping, min order, max discount, usage limits, date windows, first-order-only
- Reviews moderation, category management, hero banners, store settings (shipping fees, COD limit, WhatsApp, announcement…)
- Audit log of admin actions (AuditLog table)

### Security
- Passwords hashed with bcrypt; sessions are httpOnly, sameSite=lax cookies backed by a DB Session table (revocable)
- Separate customer and admin session cookies
- All prices computed server-side from the DB at checkout; stock decremented atomically in a transaction (no overselling)
- Zod validation on order placement; login rate-limiting; security headers in `next.config.mjs`
- Money stored as **integer paise** everywhere (no floating-point currency)

---

## 3. Going to production

### 3.1 Switch SQLite → PostgreSQL (recommended)
1. In `prisma/schema.prisma` change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL="postgresql://user:pass@host:5432/brahmavastra"` in `.env`.
3. Run `npx prisma db push && npm run seed` (or use `prisma migrate deploy` for managed migrations).

The schema is written to be Postgres-compatible (no SQLite-only features).

### 3.2 Razorpay (UPI/cards/netbanking for India)
Currently, online orders are recorded with `paymentStatus: PENDING` and you mark them PAID in admin. To take live payments:
1. Get keys from https://dashboard.razorpay.com → set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env`.
2. `npm i razorpay`
3. In `app/actions/checkout.ts`, after the order is created, create a Razorpay Order (`amount: total`, `currency: "INR"`, `receipt: order.number`) and return `razorpayOrderId` to the client.
4. On the client, load `https://checkout.razorpay.com/v1/checkout.js` and open Checkout with that order id.
5. Add `app/api/webhooks/razorpay/route.ts` verifying the `x-razorpay-signature` HMAC, then set `paymentStatus: "PAID"` + status `PAYMENT_CONFIRMED`.

### 3.3 Stripe (international cards)
Same pattern with `stripe` npm package: create a Checkout Session (currency `inr`), redirect, and confirm via webhook (`stripe.webhooks.constructEvent`).

### 3.4 Transactional email
`lib/notify.ts` contains all 17 templates (order placed/shipped/delivered, returns, low stock…) and currently logs to console. To send real email:
1. Sign up at https://resend.com (or any SMTP provider), set `RESEND_API_KEY`.
2. `npm i resend` and replace the `console.log` in `notify()` with a `resend.emails.send()` call — the TODO comment marks the exact spot.

### 3.5 Product images
Placeholder SVGs live in `public/products`. For real photography either drop files into `public/products/` and set the image URL in the admin product form, or use Cloudinary URLs directly (an env var placeholder is provided).

### 3.6 Deployment
- **Vercel:** push to GitHub → import → set env vars → deploy. Use Postgres (Neon/Supabase); SQLite won't persist on serverless.
- **VPS:** `npm run build && npm start` behind Nginx with HTTPS (Certbot). SQLite is fine for a single-server setup if you back up `dev.db`.
- Set `NEXT_PUBLIC_SITE_URL=https://yourdomain.in` for correct sitemap/OG URLs.

### 3.7 Pre-launch security checklist
- [ ] Change the seeded admin password (and email)
- [ ] Set a strong unique `SESSION_SECRET`
- [ ] HTTPS everywhere; confirm cookies are `secure` in production
- [ ] Configure payment webhooks with signature verification (never mark PAID client-side)
- [ ] Review policy page text with a legal advisor
- [ ] Set up DB backups
- [ ] Add your GA4 / Meta Pixel IDs if desired (`.env`)

---

## 4. Implemented vs. integration-ready

**Fully working now:** everything listed in section 2 — every route, button and form functions against the local DB.

**Integration-ready (stubs marked with TODO):**
- Online payment capture (orders record as PENDING until you wire Razorpay/Stripe keys — instructions above)
- Real email sending (templates done, transport is a console stub)
- Image uploads (URL-based now; wire Cloudinary for direct uploads)
- Abandoned-cart automation (table exists; no cron job)
- Blog, bulk CSV import, 2FA — not included in this version

---

## 5. Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build && npm start` | Production build & serve |
| `npm run setup` | Create DB + seed data |
| `npm run seed` | Re-seed (idempotent-ish; duplicates possible on re-run of orders) |
| `npm run db:studio` | Browse/edit the DB visually |
| `npm run db:push` | Sync schema changes to DB |

## 6. Project structure

```
app/
  (store)/        storefront pages (home, shop, product, cart, checkout, account…)
  admin/          admin panel (guarded by requireAdminPage + role permissions)
  actions/        server actions (auth, checkout, orders, admin)
  api/            pincode, variants, products JSON, newsletter, CSV export
components/       UI (Header, ProductCard, Pdp, admin forms…)
lib/              db, auth/sessions/permissions, money (paise), shop queries, notify
prisma/           schema + seed
public/           placeholder imagery (replace with photography)
```

### Design theme
Dark streetwear aesthetic: near-black ground, monospace type (SF Mono system stack — no font downloads), pill buttons and Sale badges, electric-violet accent, an "ENTER" splash intro (shown once per session, skippable, disabled for reduced-motion users), and a full-screen cinematic hero.

**Hero video:** the hero supports video out of the box — drop `hero.mp4` into `public/`, then in Admin → Content set a banner's image URL to `/hero.mp4`. Image URLs keep working as before.

Built with care for BrahmaVastra — *bold cloth, Indian soul.*
