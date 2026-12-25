
# AyWait PH

Pause muna bago sumakay. Public site for looking up a ride plate number before you ride.

## Local development

1. Start the backend first (from `../aywait.ph-backend`): `pnpm db:start`, then `pnpm db:reset` and `pnpm dev:users`. Run `pnpm db:types` there to refresh `src/lib/database.types.ts`.
2. Copy `.env.example` to `.env.local` and fill in the values from `pnpm supabase status -o env` in the backend (`API_URL` -> `NEXT_PUBLIC_SUPABASE_URL`, `ANON_KEY` -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SERVICE_ROLE_KEY` -> `SUPABASE_SERVICE_ROLE_KEY`). The Turnstile keys in the example are Cloudflare test keys.
3. `pnpm install`, then `pnpm dev` (http://localhost:3000).

Dispute email codes go to the local mail catcher (SMTP `127.0.0.1:54325`, inbox at http://127.0.0.1:54324). Telegram alerts are off locally unless you set a bot token and chat id.

Tests: `pnpm test` (vitest), `pnpm test:e2e` (Playwright; resets and reseeds the local backend DB first).

## Deploying (Vercel)

Set up the Supabase project first (see "Deploying" in `../aywait.ph-backend/README.md`). Then create a Vercel project for this repo and set these environment variables (Production, and Preview if you use previews):

| Variable | Value | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the project's anon (public) key | |
| `SUPABASE_SERVICE_ROLE_KEY` | the project's service role key | Server only. Used to read public reports (the public key can't), and for disputes (email codes, submit, proof photo upload/cleanup) and evidence checks/cleanup. Never expose it. |
| `NEXT_PUBLIC_SITE_URL` | `https://aywait.ph` | Used for sign-in redirects and share links |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | your Cloudflare Turnstile site key | |
| `TURNSTILE_SECRET_KEY` | your Cloudflare Turnstile secret key | Server only |
| `SMTP_HOST` / `SMTP_PORT` | your SMTP provider's host and port | **Required for disputes.** Server only. Sends the 6-digit email code; without these no dispute can be filed. Port 465 uses TLS. |
| `SMTP_USER` / `SMTP_PASS` | your SMTP credentials | Server only. Leave blank only for an SMTP server without auth (the local mail catcher). |
| `SMTP_FROM` | e.g. `AyWait PH <no-reply@aywait.ph>` | **Required for disputes.** A sender your SMTP provider allows. |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | a bot token and the private moderators' chat id | Optional. Server only. With both set, each new report posts its plate and a link to the admin queue, and each new dispute posts plate, reason and a link to the admin Disputes page (never an email address, what the person wrote, or a screenshot or proof photo). Leave unset to turn alerts off; a failed alert is logged and never blocks a report or dispute. |
| `ADMIN_SITE_URL` | `https://admin.aywait.ph` | Needed for a usable link in the Telegram alert. If unset, the alert is sent without a link. |

- `NEXT_PUBLIC_DEV_LOGIN` must be **unset** in production (it shows the email/password dev sign-in, which is for the local stack only).
- **Rate limit plate lookups.** In the Vercel project's Firewall, add a rate-limit rule per IP address for paths starting with `/plate/` and `/api/plate-count/` (30 requests a minute is a reasonable start). The database already refuses bulk reads with the public key; this stops someone from looking up plates one by one with a script.
- Turnstile: create a widget in the Cloudflare dashboard for your domain and use its real keys. The `1x000…` keys in `.env.example` are Cloudflare test keys that always pass; never deploy them.
- A missing required variable fails with an error naming it. The public `NEXT_PUBLIC_*` values must be present at build time; server-only values are checked when first used.
- Node: the `dev`/`build`/`start` scripts set `NODE_OPTIONS=--experimental-websocket` because supabase-js needs a global `WebSocket`, which Node 20 only provides behind that flag. On Node 22+ the flag is harmless. Confirm the build and a page load work on the first Vercel preview.
- Evidence screenshots are uploaded from the browser straight to Supabase Storage. Dispute proof photos are different: the disputer has no account, so the photo (up to 5 MB) is sent through a Server Action and uploaded by the server with the service role. `next.config.ts` raises the Server Action body limit to 6 MB for this. Vercel itself caps request bodies at 4.5 MB, so on Vercel a proof photo between about 4.4 and 5 MB is refused before the action runs.
