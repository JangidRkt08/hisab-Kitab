# Paisa

Personal expense, friend-settlement and savings tracker. Next.js 16 + shadcn/ui + Supabase, hosted free on Vercel.

## Run locally

```bash
pnpm install
cp .env.example .env.local   # fill in after the Supabase step below
pnpm dev                     # http://localhost:3000
```

Without `.env.local` the app runs in **preview mode**: every screen works, but nothing is saved.

## One-time setup (all free)

### 1. Supabase (database + login)
1. Go to [supabase.com](https://supabase.com) → **New project**. Pick region **Mumbai (ap-south-1)**, then set and save a database password.
2. **SQL Editor** → **New query** → paste all of `supabase/migrations/0001_init.sql` → **Run**.
3. **Project Settings → API Keys**: copy the **Project URL** and the **publishable key** into `.env.local`.

### 2. Google sign-in
1. [console.cloud.google.com](https://console.cloud.google.com) → create a project → **APIs & Services → OAuth consent screen** → External, then fill in the app name and your email.
2. **Credentials → Create credentials → OAuth client ID** → *Web application*.
   - Authorized redirect URI: `https://<your-project>.supabase.co/auth/v1/callback`
3. Copy the Client ID and Secret into Supabase → **Authentication → Sign In / Providers → Google** → enable it and save.
4. Supabase → **Authentication → URL Configuration**:
   - Site URL: your Vercel URL (later), e.g. `https://paisa-xyz.vercel.app`
   - Redirect URLs: add `http://localhost:3000/**` and `https://paisa-xyz.vercel.app/**`

### 3. Deploy on Vercel
1. Push this folder to a GitHub repo (private is fine).
2. [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
3. Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `CRON_SECRET` (any long random string).
4. Deploy, then put the Vercel URL into Supabase's Site URL and Redirect URLs (step 2.4).

### 4. Keep the free database awake
Supabase pauses free projects after 7 days with no activity. Two jobs prevent that:
- **Vercel Cron** (`vercel.json`) calls `/api/keep-alive` every day at 09:00 IST, and that route reads the database.
- **GitHub Actions** (`.github/workflows/keep-alive.yml`) runs every 3 days as a backup. In the GitHub repo, go to **Settings → Secrets and variables → Actions** and add `APP_URL` (your Vercel URL) and `CRON_SECRET`.

Check it: `curl -H "Authorization: Bearer <CRON_SECRET>" https://<your-app>/api/keep-alive` should return `{"ok":true,...}`.

### 5. Install on your phone
Open the Vercel URL in Chrome (Android) or Safari (iPhone) → **Add to Home screen**.
