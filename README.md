# Clarity

A calm, minimal personal productivity and life management app ("personal external brain").

## Tech Stack
- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS + custom accessible UI components (`lucide-react` icons)
- Supabase (Postgres, Auth with Email + Google OAuth, Row Level Security)
- Zod, date-fns, next-themes, Vitest

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from your Supabase project settings.

3. Apply database migrations:
   Run the SQL in `supabase/migrations/0001_initial_schema.sql` in your Supabase SQL Editor (or via Supabase CLI `supabase db push`).
   - Enable **Email** and **Google** providers in Supabase Authentication -> Providers.
   - Add `http://localhost:3000/auth/callback` (and your production Vercel URL `/auth/callback`) to Supabase Redirect URLs.

4. Start the development server:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev` — Start local dev server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler check
- `npm test` — Run Vitest unit tests
- `npm run build` — Build production bundle
