
# AyWait PH

Pause muna bago sumakay. Public site for looking up a ride plate number before you ride.

## Local development

1. Start the backend first (from `../aywait.ph-backend`): `pnpm db:start`, then `pnpm db:reset` and `pnpm dev:users`. Run `pnpm db:types` there to refresh `src/lib/database.types.ts`.
2. Copy `.env.example` to `.env.local` and fill in the values from `pnpm supabase status -o env` in the backend (`API_URL` -> `NEXT_PUBLIC_SUPABASE_URL`, `ANON_KEY` -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SERVICE_ROLE_KEY` -> `SUPABASE_SERVICE_ROLE_KEY`). The Turnstile keys in the example are Cloudflare test keys.
3. `pnpm install`, then `pnpm dev` (http://localhost:3000).

Tests: `pnpm test` (vitest), `pnpm test:e2e` (Playwright; resets and reseeds the local backend DB first).
