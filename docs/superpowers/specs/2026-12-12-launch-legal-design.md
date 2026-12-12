# Launch legal hardening (Option B) — short design

**Why:** Reduce legal exposure at public launch, mainly cyber libel (RA 10175) and Data Privacy Act (RA 10173) gaps, while keeping AyWait a lightweight web app. AyWait is run by one individual, who is the personal information controller and acts as DPO.

**Goals:** finish terms and privacy wording; get users to agree to terms before reporting; stop search engines indexing plate pages; stop showing reports older than 18 months.
**Non-goals:** driver replies (later follow-up); company formation; cookie banner (no tracking cookies are used).
**Anti-goals:** heavy consent walls, new dependencies, anything that slows checking a plate.

## Approaches
- A — wording only. Rejected: leaves the biggest risk (libel spread via search, stale reports) untouched.
- **B — wording + noindex + 18-month expiry. Picked by you.**
- C — B plus driver replies. Deferred: new table, form, admin moderation; roughly doubles the work.

## Design

### Frontend (`aywait.ph-frontend`)
1. **Terms** (`src/app/terms/page.tsx`): drop "Draft", set an effective date, and add these sections: Who runs AyWait; Eligibility (18+); Not an emergency service (911, LTFRB 1342); Reports older than 18 months are hidden; Your responsibility (you're responsible for what you submit, no defamatory or false content, you indemnify AyWait); Content licence (you let AyWait show your report); No warranties / limitation of liability; Trademarks (app names belong to their owners, used only to identify them); Changes to these terms; Governing law (Philippines).
2. **Privacy notice** (`src/app/privacy/page.tsx`): drop "Draft" and add: controller identity and DPO contact; lawful basis (legitimate interest in commuter safety, RA 10173 s.12(f)); **drivers and vehicle owners as data subjects** (a plate tied to reports may identify them; how to dispute or request correction); concrete retention (public view hidden after 18 months; account email and screenshots deleted on request; proof photos 30 days after a decision); storage outside the Philippines (Supabase, Vercel, Cloudflare, Google); no ads and no tracking cookies, only sign-in session cookies; breach notification to the NPC; the right to complain to the National Privacy Commission.
3. **Consent at the point of use:**
   - Sign-in (`SignIn.tsx`): a line under the button: "By continuing you confirm you're 18 or older and agree to the Terms and Privacy notice."
   - Report attestation checkbox (`ReportForm.tsx`): add "...and I agree to the Terms of use".
   - Dispute submit (`DisputeFlow.tsx`): a line near submit: "By submitting you agree to the Terms and Privacy notice."
4. **Noindex:** plate pages get `robots: { index: false, follow: false }` metadata. Add `src/app/robots.ts` that disallows `/plate/`, `/review` and `/report`, and allows the rest.
5. **About** (`src/app/about/page.tsx`): one line saying reports older than 18 months are hidden.
6. **TripLogNotice:** add "Reports older than 18 months are not shown."

### Backend (`aywait.ph-backend`)
7. New migration: recreate `public_reports` and `plate_summary` with an extra condition, `incident_date >= ((now() at time zone 'Asia/Manila')::date - interval '18 months')`, applied in both of `plate_summary`'s subqueries. Columns stay the same; re-apply `security_barrier` and the existing grants. Nothing is deleted; moderators still see every report in the admin app.

### Placeholders
- Operator name: `[OPERATOR NAME]` until you supply it.
- Contact: `hello@aywait.ph` (existing).

## Left to the builder
Exact sentence wording (plain, short, matching the existing voice); section order; effective date = launch date placeholder.

**Reminder:** a Philippine lawyer should review the final text before launch.
