# One Year With Nazzy ♡ — Analytics, Instagram OAuth & Deployment Guide

This guide walks through every step required to activate live **Supabase analytics**, **private `/admin` login**, and **official Meta Instagram Login** on Vercel.

---

## 1. Create a Supabase Project & Run the Database Migration

1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor** in your Supabase Dashboard.
3. Paste the entire contents of [`supabase/migrations/001_analytics_schema.sql`](./supabase/migrations/001_analytics_schema.sql) and click **Run**.
   - This creates all 6 core tables (`visitors`, `sessions`, `visitor_events`, `video_analytics`, `consent_records`, `instagram_connections`), plus `oauth_states`, `app_settings`, indexes, triggers, and strict Row Level Security (RLS).
4. Go to **Project Settings → API** and copy:
   - **Project URL** (`SUPABASE_URL` and `VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)
   - **service_role secret key** (`SUPABASE_SERVICE_ROLE_KEY` — **server-only, NEVER prefix with `VITE_`**)

---

## 2. Create Your Private Admin Account (Supabase Auth)

1. In Supabase Dashboard, go to **Authentication → Users → Add user → Create new user**.
2. Enter your admin email and a strong password, and check **Auto Confirm User**.
3. Set `ADMIN_EMAILS=your-admin-email@example.com` in your Vercel environment variables so **only** your email is authorized to call `/api/admin/*`.

---

## 3. Set Up Meta Developer App & Instagram Login

> **Important Meta Platform Note:** Meta's official **Instagram API with Instagram Login** (`instagram_business_basic`) only supports **Instagram Creator or Business accounts** (Personal consumer accounts are not supported by Meta's API). In Development Mode, only accounts added as **App Testers** can authorize; serving arbitrary external Professional accounts in Production requires Meta **Business Verification** and **App Review**. Visitors who decline or use a Personal account can always click **NO, THANK YOU** to enter anonymously.

1. Sign in at [https://developers.facebook.com](https://developers.facebook.com).
2. Click **Create App** → choose **Other** → **Business** (or select the **Manage messaging & content on Instagram** use case).
3. In the App Dashboard, add the **Instagram** product (**Instagram API with Instagram Login**).
4. Under **Instagram → API setup with Instagram login**:
   - Copy your **Instagram App ID** (`INSTAGRAM_APP_ID`).
   - Copy your **Instagram App Secret** (`INSTAGRAM_APP_SECRET` — **server-only**).
   - Add your OAuth Redirect URI:
     ```
     https://YOUR-VERCEL-DOMAIN.vercel.app/api/instagram/callback
     ```
   - Ensure the `instagram_business_basic` permission is enabled.
5. *(Development Mode testing)* Under **App Roles → Roles**, add your (and any test) Instagram Professional account as an **Instagram Tester** and accept the invite inside Instagram Settings → Website Permissions → Apps and Websites → Tester Invites.

---

## 4. Generate a Token Encryption Key

Generate a 32-byte hex key for AES-256-GCM encryption of Instagram tokens stored server-side:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Save the 64-character hex string as `TOKEN_ENCRYPTION_KEY`.

---

## 5. Configure Environment Variables on Vercel

In your Vercel Project → **Settings → Environment Variables**, add every variable from [`.env.example`](./.env.example):

| Variable | Scope | Notes |
|---|---|---|
| `SUPABASE_URL` | Server | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | **Secret** — never expose to browser |
| `ADMIN_EMAILS` | Server | Comma-separated admin email(s) |
| `INSTAGRAM_APP_ID` | Server | From Meta App → Instagram Login |
| `INSTAGRAM_APP_SECRET` | Server | **Secret** — never expose to browser |
| `INSTAGRAM_REDIRECT_URI` | Server | `https://your-domain.vercel.app/api/instagram/callback` |
| `TOKEN_ENCRYPTION_KEY` | Server | 64-char hex key from Step 4 |
| `APP_BASE_URL` | Server | `https://your-domain.vercel.app` |
| `VITE_SUPABASE_URL` | Public | Same Supabase project URL (for `/admin` login) |
| `VITE_SUPABASE_ANON_KEY` | Public | Supabase `anon` key (for `/admin` login) |

---

## 6. Local Development & Testing

1. Copy `.env.example` to `.env.local` and fill in your keys (`.env.local` is gitignored).
2. For local frontend-only testing:
   ```bash
   npm run dev
   ```
3. For full local testing including `/api/*` Vercel Serverless Functions:
   ```bash
   npx vercel dev
   ```
4. Visit:
   - Public anniversary website: `http://localhost:3000/`
   - Private admin dashboard: `http://localhost:3000/admin`

---

## 7. Production Deployment on Vercel

1. Push to `main` on GitHub (`https://github.com/cezarsaysay30-pixel/aniversarry.git`).
2. Vercel automatically builds using `npm run build` (`tsc -b && vite build`), outputs `dist/`, and deploys all `/api/*` serverless functions.
3. Verify:
   - `/` loads the Consent Gate (`YES ♡` / `NO, THANK YOU`) → Opening Envelope → Main Anniversary Website.
   - `/admin` loads the completely separate Admin Sign In screen and authenticates against Supabase Auth.
   - `/api/admin/dashboard` without a valid Bearer token returns `401 Unauthorized`.
