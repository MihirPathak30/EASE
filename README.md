# EASE — Pune Metro Last-Mile Feeder & Verified Corporate Carpool

Production-ready Next.js application for **EASE**, focused on **Ramwadi Metro ↔ Kharadi IT Corridor (Line 2)** with expansion support for **Hinjewadi Line 3**.

## Architecture (Dual-Mode Production + Local Preview)
EASE automatically switches between **Local Preview Mode** and **Full Production Mode** based on `.env.local`:
- **Database:** Uses **Supabase PostgreSQL** (`supabase/schema.sql`, `supabase/seed.sql`) with atomic seat-reservation RPCs (`reserve_shuttle_seat`, `reserve_carpool_seat`) when Supabase keys are set; otherwise falls back to `data/db.json`.
- **Corporate Email Auth:** Uses **Supabase Auth 6-digit Email OTP** (`/api/auth/otp`) when Supabase is configured.
- **Payments:** Uses **Razorpay Orders + HMAC-SHA256 Signature Verification** (`/api/payments/order`, `/api/payments/verify`) when `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` are set.
- **Runtime Health:** `GET /api/health` and the **Ops & B2B Revenue** dashboard show live active modes (`database`, `auth`, `payments`).

---

## Option 1: Deploy to Vercel + Supabase + Razorpay (Serverless Cloud)
1. **Create Supabase Project:**
   - Open Supabase SQL Editor and run `supabase/schema.sql`, then `supabase/seed.sql`.
   - In **Authentication → Providers → Email**, enable Email OTP.
2. **Create Razorpay Keys:**
   - Generate Test/Live API Keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) in the Razorpay Dashboard and enable UPI.
3. **Push to GitHub & Deploy on Vercel:**
   - Import the repo in Vercel and add the 5 env vars from `.env.example`.
   - Click **Deploy**.

## Option 2: Self-Host on Any VPS (Docker + Auto-HTTPS Caddy)
1. Copy `.env.example` to `.env.local` (leave blank for persistent local volume storage or add Supabase/Razorpay keys).
2. Update `Caddyfile` with your domain name (e.g. `easepune.in`) for automatic HTTPS.
3. Start the production stack:
   ```bash
   docker compose up -d --build
   ```
