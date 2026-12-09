
# AyWait PH

Pause muna bago sumakay. Public site for looking up a ride plate number before you ride.

## Local development

1. Start the backend first (from `../aywait.ph-backend`): `pnpm db:start`, then `pnpm db:reset` and `pnpm dev:users`. Run `pnpm db:types` there to refresh `src/lib/database.types.ts`.
2. Copy `.env.example` to `.env.local` and fill in the values from `pnpm supabase status -o env` in the backend (`API_URL` -> `NEXT_PUBLIC_SUPABASE_URL`, `ANON_KEY` -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SERVICE_ROLE_KEY` -> `SUPABASE_SERVICE_ROLE_KEY`). The Turnstile keys in the example are Cloudflare test keys.
3. `pnpm install`, then `pnpm dev` (http://localhost:3000).

Tests: `pnpm test` (vitest), `pnpm test:e2e` (Playwright; resets and reseeds the local backend DB first).

## Deploying (Vercel)

Set up the Supabase project first (see "Deploying" in `../aywait.ph-backend/README.md`). Then create a Vercel project for this repo and set these environment variables (Production, and Preview if you use previews):

| Variable | Value | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the project's anon (public) key | |
| `SUPABASE_SERVICE_ROLE_KEY` | the project's service role key | Server only. Used for review requests and evidence checks/cleanup. Never expose it. |
| `NEXT_PUBLIC_SITE_URL` | `https://aywait.ph` | Used for sign-in redirects and share links |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | your Cloudflare Turnstile site key | |
| `TURNSTILE_SECRET_KEY` | your Cloudflare Turnstile secret key | Server only |

- `NEXT_PUBLIC_DEV_LOGIN` must be **unset** in production (it shows the email/password dev sign-in, which is for the local stack only).
- Turnstile: create a widget in the Cloudflare dashboard for your domain and use its real keys. The `1x000…` keys in `.env.example` are Cloudflare test keys that always pass; never deploy them.
- A missing required variable fails with an error naming it. The public `NEXT_PUBLIC_*` values must be present at build time; server-only values are checked when first used.
- Node: the `dev`/`build`/`start` scripts set `NODE_OPTIONS=--experimental-websocket` because supabase-js needs a global `WebSocket`, which Node 20 only provides behind that flag. On Node 22+ the flag is harmless. Confirm the build and a page load work on the first Vercel preview.
- Evidence screenshots are uploaded from the browser straight to Supabase Storage, so no file passes through a Server Action (Vercel limits request bodies to 4.5 MB).
