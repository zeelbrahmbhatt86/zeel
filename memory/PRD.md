# PRD — Shree Mahakali Foam & Furnishing

## Problem Statement
Create a professional business website for "Shree Mahakali Foam and Furnishing" (Ahmedabad). Premium navy & gold theme. Features: (1) Product catalog of 32D–memory–rubber foam mattresses + pillows/cushions/furnishings, (2) Referral Partner page with Google sign-in generating a unique referral code and earnings dashboard, (3) Cash-on-Delivery-only checkout, (4) Admin tracking where the referral code is captured on each order so the owner sees which partner referred the sale. Contact: B-3, Vijay Plaza, 132ft Ring Road, Ahmedabad — 9737668832.

## Architecture
- **Frontend**: React 19 + React Router 7, Tailwind, shadcn/ui, sonner, lucide-react. Fonts: Cormorant Garamond (display) + Outfit (body). Global navy `#020617` background with gold `#D4AF37` accents.
- **Backend**: FastAPI + Motor (MongoDB). All routes under `/api`. Emergent Google Auth via `/auth/session` exchanging session_id → session_token cookie (httpOnly, secure, sameSite=none, 7-day expiry).
- **Auth**: Emergent-managed Google. Admin gate via `ADMIN_EMAILS` env var.
- **Catalog**: Static product list (12 SKUs) served from backend (`/api/products`). Mongo not used for catalog.
- **Cart**: Client-side (localStorage). Referral code persisted across sessions; auto-captured from `?ref=CODE` deep links.
- **Orders**: COD-only. Stored in `db.orders` with `referral_code`, `referred_partner_id`, `referred_partner_name`.

## User Personas
1. **Customer** — browses catalog, places COD order, optionally enters referral code.
2. **Referral Partner** — interior designer/builder/influencer; Google sign-in, gets unique code, shares link `?ref=CODE`, tracks orders & ~5% commission.
3. **Admin/Owner** — Google sign-in with email in `ADMIN_EMAILS`; views all orders with referral attribution, updates order status, sees partner leaderboard.

## Core Requirements (Static)
- Premium navy/gold theme; no AI-slop violet/white gradients.
- Mattress variants: 32D, 40D, 50D, Memory Foam, Rubber Foam, Hybrid.
- Categories: Mattresses, Pillows, Cushions, Furnishings.
- COD-only checkout. Free delivery ≥ ₹5,000, else ₹299.
- Contact info visible across header CTA, footer, Home, Contact page.

## Implemented (2026-02)
- Backend: `/api/auth/session`, `/auth/me`, `/auth/logout`; `/products`, `/products/{id}`; `/referral/{code}`, `/partner/stats`; `/orders` (COD with referral capture); `/admin/orders`, `/admin/orders/{id}` PATCH, `/admin/partners`.
- Frontend pages: Home (hero/categories/featured/partner-strip/address), Catalog (category + density filters), Product Detail (size selector, Add to Cart, Buy Now), Cart, Checkout (form + referral apply + COD success), Partner (unauth landing + dashboard with code/copy/share/stats/orders table), Admin (orders + partners tabs, status select), Contact (cards + Google Map embed).
- Tested: 20/20 backend + 10/10 frontend flows passing.

## Backlog
- **P1**: Server-side product price validation in `/api/orders` (currently trusts client price — minor risk for COD).
- **P1**: Backend-driven commission % config (currently hardcoded 5% in two places).
- **P2**: WhatsApp share template prefilled with partner code & catalog link.
- **P2**: Stripe / UPI prepaid payment toggle (currently COD only by design).
- **P2**: Bulk B2B enquiry form (builders/hotels).
- **P2**: Product image gallery (multiple shots per SKU).
- **P3**: SMS/email order confirmation to customer.
- **P3**: Partner payout ledger (mark commission paid).

## Test Credentials
See `/app/memory/test_credentials.md`.
