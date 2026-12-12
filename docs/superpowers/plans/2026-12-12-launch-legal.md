# Launch Legal Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship option B: launch-ready terms and privacy wording, consent lines where people act, plate pages kept out of search engines, and public reports hidden after 18 months.

**Architecture:** Wording and metadata changes in the Next.js frontend; one Supabase migration that recreates the two public views with an 18-month incident-date filter. No new tables or dependencies.

**Tech Stack:** Next.js (App Router, see `node_modules/next/dist/docs/` before touching metadata/robots APIs), Tailwind, Playwright e2e; Supabase Postgres + pgTAP (`pnpm db:test`).

**Spec:** `docs/superpowers/specs/2026-12-12-launch-legal-design.md`

## Global Constraints

- Retention window: `incident_date >= ((now() at time zone 'Asia/Manila')::date - interval '18 months')`. Nothing deleted.
- Operator name placeholder, verbatim: `[OPERATOR NAME]`. Contact: `hello@aywait.ph`.
- Effective date placeholder, verbatim: `[LAUNCH DATE]`. Remove every "Draft." banner.
- Copy voice: plain, short sentences, second person, matching existing pages. No new dependencies.
- Two repos, one branch each named `launch-legal`: `aywait.ph-backend`, `aywait.ph-frontend`. Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A report dated exactly 18 months ago is still shown; one day older is hidden (boundary). → Task 1 test.
2. A plate whose every report is older than 18 months has no `plate_summary` row, so the page shows "No reports yet". → Task 1 test.
3. A plate with mixed old and new reports counts only the new ones in `report_count`, `category_counts` and `last_incident_date`. → Task 1 test.
4. `robots.txt` must not block `/`, `/about`, `/privacy`, `/terms`. → Task 2 test.
5. Anon still cannot read `reports` directly after the views are recreated (grants preserved). → Task 1 test.

---

### Task 1: Backend — hide reports older than 18 months

**Files:**
- Create: `aywait.ph-backend/supabase/migrations/20261212000100_report_retention.sql`
- Create: `aywait.ph-backend/supabase/tests/110_retention.test.sql`

**Interfaces:**
- Produces: `public_reports` and `plate_summary` with the same columns as today, filtered to the retention window.

- [ ] **Step 1: Branch** — `git -C aywait.ph-backend checkout -b launch-legal`
- [ ] **Step 2: Write the failing test** `110_retention.test.sql` (pgTAP, `begin; plan(n); … finish(); rollback;`, style of `100_platform.test.sql`). Insert one auth user and verified reports for:
  - plate `OLD1234`: one report at `current_date - interval '18 months' - interval '1 day'`
  - plate `EDGE1234`: one report at `(current_date - interval '18 months')::date`
  - plate `MIX1234`: one old (`- 19 months`, category `harassment`) and one recent (`current_date - 1`, category `other`)
  
  As `anon`, assert:
  - `public_reports` has 0 rows for `OLD1234`, 1 for `EDGE1234`
  - `plate_summary` has no row for `OLD1234`
  - `plate_summary.report_count` = 1 for `MIX1234`, `category_counts` = `'{"other": 1}'::jsonb`, `last_incident_date` = `current_date - 1`
  - `throws_ok('select * from reports')` with code `42501`
- [ ] **Step 3: Run** `pnpm --dir aywait.ph-backend db:reset && pnpm --dir aywait.ph-backend db:test` → expect 110 to FAIL on the OLD/MIX assertions.
- [ ] **Step 4: Write the migration**: `create or replace view` for both views, copying the definitions from `20261210000100_report_status_v2.sql`, adding the retention condition to `public_reports` and to **both** `reports` scans in `plate_summary`. Re-apply `security_barrier = true` and the same `revoke`/`grant` lines used for these views in that migration.
- [ ] **Step 5: Run** `db:reset && db:test` → all tests pass, including 000–100.
- [ ] **Step 6: Commit** — `feat: hide public reports older than 18 months`

### Task 2: Frontend — keep plate, report and dispute pages out of search engines

**Files:**
- Create: `aywait.ph-frontend/src/app/robots.ts`
- Modify: `aywait.ph-frontend/src/app/plate/[plate]/page.tsx` (add metadata)
- Create: `aywait.ph-frontend/e2e/legal.spec.ts`

**Interfaces:**
- Produces: `/robots.txt` with `Disallow: /plate/`, `/report`, `/review`; plate pages with `<meta name="robots" content="noindex, nofollow">`.

- [ ] **Step 1: Branch** — `git -C aywait.ph-frontend checkout -b launch-legal`
- [ ] **Step 2: Write failing tests** in `e2e/legal.spec.ts`:
  - `robots.txt disallows plate, report and dispute pages`: GET `/robots.txt`, body contains `Disallow: /plate/`, `Disallow: /report`, `Disallow: /review`, and does **not** contain `Disallow: /\n` (no blanket block).
  - `plate pages are noindex`: goto `/plate/ABC1234`, `meta[name="robots"]` content contains `noindex`.
- [ ] **Step 3: Run** `pnpm --dir aywait.ph-frontend test:e2e e2e/legal.spec.ts` → FAIL.
- [ ] **Step 4: Implement** `robots(): MetadataRoute.Robots` in `robots.ts` (rules for `userAgent: '*'`: `allow: '/'`, `disallow: ['/plate/', '/report', '/review']`), and `export const metadata = { robots: { index: false, follow: false } }` on the plate page.
- [ ] **Step 5: Run** the spec → PASS.
- [ ] **Step 6: Commit** — `feat: keep plate, report and dispute pages out of search engines`

### Task 3: Frontend — terms, privacy, about and trip-log wording

**Files:**
- Modify: `src/app/terms/page.tsx`, `src/app/privacy/page.tsx`, `src/app/about/page.tsx`, `src/components/TripLogNotice.tsx`
- Modify: `e2e/pages.spec.ts` (only if an existing assertion's text changes), `e2e/legal.spec.ts`

- [ ] **Step 1: Write failing tests** in `e2e/legal.spec.ts`:
  - `terms are final and cover launch clauses`: `/terms` main has no text `Draft`; contains `[OPERATOR NAME]`, `18`, `911`, `18 months`, `Philippines`, `trademarks`.
  - `privacy names the controller and covers drivers`: `/privacy` main has no `Draft`; contains `[OPERATOR NAME]`, `Data Protection Officer`, `legitimate interest`, `drivers`, `outside the Philippines`, `National Privacy Commission`, `18 months`, `tracking cookies`.
  - `plate page notice mentions 18 months`: `/plate/ABC1234` contains `older than 18 months`.
  - `about mentions 18 months`: `/about` contains `18 months`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Rewrite the terms** with the sections in spec item 1, in that order, keeping the existing "What reports are", "Submitting reports", "Plate labels", "Disputes" and "Contact" content. Header line: `Effective [LAUNCH DATE].`
- [ ] **Step 4: Rewrite the privacy notice** with the additions in spec item 2, keeping all existing facts (dispute email use, 30-day proof deletion, processors list).
- [ ] **Step 5: Add** one sentence to About (`Reports older than 18 months are no longer shown.`) and append `Reports older than 18 months are not shown.` to `TripLogNotice`.
- [ ] **Step 6: Run** `test:e2e e2e/legal.spec.ts e2e/pages.spec.ts` → PASS. Fix any existing `pages.spec.ts` assertion only if its text was intentionally changed.
- [ ] **Step 7: Commit** — `feat: launch-ready terms and privacy notice`

### Task 4: Frontend — consent lines where people act

**Files:**
- Modify: `src/components/SignIn.tsx`, `src/app/report/ReportForm.tsx` (attestation label ~line 356), `src/app/review/DisputeFlow.tsx` (near the final submit button)
- Modify: `e2e/legal.spec.ts`

- [ ] **Step 1: Write failing tests**:
  - `sign-in asks for 18+ and agreement`: on `/report` signed out, text `By continuing you confirm you're 18 or older and agree to the` is visible with links named `Terms` → `/terms` and `Privacy notice` → `/privacy`.
  - `dispute submit shows agreement line`: walk the dispute flow as far as the existing `review.spec.ts` does to reach submit, then expect `By submitting you agree to the` with a `Terms` link. (Reuse that spec's helpers; if reaching submit needs Turnstile/email, assert in `review.spec.ts`'s existing submit-step test instead.)
  - Report attestation: extend the existing attestation assertion in `report.spec.ts` (if any) to include `Terms of use`; otherwise skip — the label is covered by visual review.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the three lines exactly as in spec item 3; links use `next/link` with the existing `font-semibold underline` style. Attestation label ends `…and I agree to the <Link href="/terms">Terms of use</Link>.`
- [ ] **Step 4: Run** full `pnpm test:e2e`, `pnpm lint`, `npx tsc --noEmit` → all pass.
- [ ] **Step 5: Commit** — `feat: ask for terms agreement at sign-in, report and dispute`

### Wrap-up
- Push both `launch-legal` branches, open one PR per repo; the frontend PR notes the backend migration must deploy first (or together), and lists `[OPERATOR NAME]` / `[LAUNCH DATE]` as placeholders to fill before launch.
