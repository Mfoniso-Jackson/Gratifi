# Launch Checklist

Use this checklist after the repo is deployed and before taking live payments.

## Supabase

- Create a Supabase project.
- Run `supabase/migrations/001_initial_gratifi.sql`, then `002_pilot_playbook.sql`, `003_access_control.sql`, `004_qr_scans.sql`, `005_billing_and_signup.sql`, `006_staff_accounts.sql`, `007_sponsors.sql`, `008_pilot_end_dreams_wall.sql` and `009_data_requests_and_brand_billing.sql`.
- In Supabase Auth, set the Site URL to your domain and keep email confirmation on: self-serve venue sign-ups and staff invites both send emails.
- Turn off public sign-ups in Supabase Auth, or keep them on: accounts without a role in `admin_users` get no access either way.
- Grant yourself access with `pnpm grant:access <email> admin`, and venue owners with `pnpm grant:access <email> owner <venue-slug>`.
- Copy the project URL, anon key, and service role key into Vercel.
- Create the first admin user with `pnpm seed:demo` or through Supabase Auth.
- Confirm RLS is enabled on `venues`, `workers`, and `recognition_events`.

## Stripe

- Create products are not required; GratiFi creates Checkout Sessions dynamically.
- Add a webhook endpoint for `/api/stripe/webhook`.
- Subscribe to `checkout.session.completed`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed` and `customer.subscription.created`, `.updated` and `.deleted`, and `invoice.paid`, `invoice.voided` and `invoice.marked_uncollectible` (sponsor invoices).
- Switch on the Stripe customer portal so venues can manage their plan.
- Set `STRIPE_WEBHOOK_SECRET` in Vercel.
- Run one Stripe test payment and confirm a `recognition_events` row is created.

## Blockchain record (Base)

- Deploy to Base Sepolia first with `npm run deploy:base-sepolia` (see docs/base-deployment.md).
- Set `GRATIFI_PROTOCOL_CONTRACT_ADDRESS`.
- Run a test payment and confirm `anchor_status` moves to `confirmed`.
- Deploy to Base mainnet (`npm run deploy:base`) only after the full test-mode path works.

## Vercel

- Import the GitHub repo.
- Set the Vercel root directory to `platform`.
- Add every variable from `.env.example`.
- Confirm the build command is `pnpm exec next build`.
- Confirm the install command is `pnpm install --frozen-lockfile`.

## Pilot

- Create one real venue.
- Add two or three workers.
- Generate venue and worker QR codes.
- Test QR scanning from a phone.
- Confirm the success page says: `Thank you — your recognition has been permanently recorded.`
- Export CSV from `/admin/events`.

## Pilot Playbook

- Run `supabase/migrations/002_pilot_playbook.sql`.
- Open `/admin/pilot`.
- Set each venue contact, type, status, pilot dates, and follow-up date.
- Complete the QR deployment checklist.
- Record feedback and evidence links.
- Export a venue case study from `/admin/pilot/[venueId]/case-study`.

## Growth features

- Self-serve sign-up lives at `/for-venues`; each venue's referral link is on its admin page.
- Venues choose a plan at `/admin/billing` (Stripe test mode first). Turn on the Stripe customer portal for "Manage billing".
- Staff sign in at `/staff/login` after a manager invites them from the Staff page.
- Payroll export is at `/admin/payroll` (Pro, the add-on, or during the pilot).
- Dreams without money (a staff member's vision, approved by their manager) are on by default. Turn
  them off with `GRATIFI_DREAMS_ENABLED=false`.
- Sponsors and the Dream Fund stay off until legal sign-off. Set them up at `/admin/sponsors`, then set `GRATIFI_SPONSORS_ENABLED=true` to show them to customers.
- **When a pilot ends without a plan:** venues get a 7-day grace period (`PILOT_GRACE_DAYS`), then stop taking new tips. Their dashboard, history, payroll export and billing keep working, and choosing a plan restarts them at once. Tick "Don't bill this venue" on a venue's admin page for founding pilots you've comped.
- Staff can propose their own dream at `/staff`; managers approve it on the Staff page. Venue owners can block sponsors on their venue's page. The public Dream Wall is at `/dreams`. All three show only when sponsors are switched on.
- Data requests arrive at `/admin/data-requests` from the public form at `/privacy/requests`. Reply within one month, and check who the person is before sending data or erasing anything.
- Sponsors are invoiced for placement fees from each sponsor's page (Stripe Invoicing).
- Run the browser tests locally with `pnpm test:e2e`; CI runs them on every pull request.

## Hourly batches, legal pages and fees (migration 012)

- Apply `supabase/migrations/012_batches_timestamps_fees.sql`.
- Add repository secrets `GRATIFI_APP_URL` and `CRON_SECRET` so the hourly batch runs
  (`.github/workflows/anchor-hourly.yml`). Check the first batch on the Protocol page.
- Get `/privacy` and `/terms` reviewed: fill in every [bracketed] detail, answer the "For review"
  boxes, then remove the draft banner in `components/LegalPage.tsx`.
- The Overview shows how often customers cover the card fee.

## Venue payouts (migration 013)

- Apply `supabase/migrations/013_venue_payouts.sql`.
- Enable Stripe Connect (Express) and add `account.updated` from connected accounts to the webhook.
  See `docs/stripe-connect.md`.
- Each venue sets up payouts from its venue page before it can take card tips.
- Before the first refund, check the steps for reversing the transfer to the venue.

## Salted fingerprints (migration 014)

- Apply `supabase/migrations/014_hash_salt.sql` before the first live tip. Every tip from then on gets
  its own salt (protocol `gratifi-v2`); see `docs/protocol/hashing-standard.md`.

## Automatic refund and dispute reversals (migration 015)

- Apply `supabase/migrations/015_payment_adjustments.sql`.
- Make a test-mode refund of a tip and check the venue's transfer shows a reversal and a row appears in
  `payment_adjustments`.
- Decide whether Stripe's dispute fee should be charged to the venue (currently GratiFi pays it).

## Close public reads (migration 016)

- Apply `supabase/migrations/016_close_public_reads.sql` before the first live tip. It removes the two
  policies that let anyone with the public key read every column of active venues and staff (contact
  details, feedback, Stripe fields, sign-in IDs). Pages and the public API read on the server and show
  public fields only.
- Check it worked: with the public (anon) key, `select * from venues` and `select * from workers`
  should return no rows. Then open a staff tip page and a venue page and check they still load.

## Customer data requests check the card (migration 017)

- Apply `supabase/migrations/017_data_request_card_check.sql`.
- Customers now give the last 4 digits of the card they paid with. The admin page checks them against
  the card Stripe holds for each matching tip, and only tips paid with that card can be sent or deleted.
- Test it with a live test-mode tip: send a request with the right digits (the tip can be selected) and
  with wrong digits (it can't).

## Website listing and legal pages

- Set `NEXT_PUBLIC_APP_URL` to the real address, then check `/sitemap.xml` and `/robots.txt` use it.
  Staff tip pages, admin and staff areas are kept out of search on purpose.
- Fill in the `GRATIFI_LEGAL_*` business details (see `docs/environment.md`) and redeploy. The draft
  banner on `/privacy` lists anything still missing.
- After the lawyer's review, replace the time periods still in [square brackets] in the page code, then
  set `GRATIFI_LEGAL_APPROVED=true`.

## Pilot scorecard and hiding notes (migration 018)

- Apply `supabase/migrations/018_pilot_scorecard.sql`. It adds the staff tip views log, the owner's
  day 25 answer on paying, and the time a note was hidden.
- Set each pilot venue's start date so the scorecard on `/admin/pilot` counts from it.
- Check a manager can press **Hide note** on the Tips page, and the note disappears from the staff view.

## Staff visit privacy (migration 019)

- Apply `supabase/migrations/019_staff_views_admin_only.sql`. Venue owners can no longer read the days
  each staff member opened their tips page. Only GratiFi admins can, and the pilot page shows a
  venue-wide share. This matches the privacy notice, which says the record is never used to judge
  anyone's work.
- The privacy notice now lists the staff visit record and hidden notes. Add both to the lawyer's review,
  with a retention period for the visit record.

## Notes without a tip (migration 020)

- Apply `supabase/migrations/020_thank_you_notes.sql`. Customers can now send a note with no tip.
  These notes skip Stripe, payroll and the permanent record, and nothing about the sender is stored.
- Send one test note on a live venue's tip page and check it appears on the staff page and under
  "Notes without a tip" on the Tips page. Remove it there.
- Free notes are limited to 5 per person every 10 minutes and 30 per staff member an hour. If staff
  get spam, tell GratiFi; the limits are in `app/api/v1/recognitions/route.ts`.
- Add the new privacy wording on notes without a tip to the lawyer's review.

## Dreams without a cost (migration 021)

- Apply `supabase/migrations/021_dreams_without_cost.sql`. Staff can now share a dream without a cost.
- Ask the lawyer to confirm that the money side of dreams ("put my tip toward a dream", progress bars,
  sponsor matching) is allowed, including at venues that share tips among staff. Until then, leave
  `GRATIFI_SPONSORS_ENABLED` off.

## Keep this one (migration 022)

- Apply `supabase/migrations/022_kept_notes.sql`. Staff can star notes that meant something to them.
  The table has no read policies on purpose: only the staff member's own page shows which notes they
  kept. Managers can't see it.
- Add the "Keep this one" privacy wording to the lawyer's review.

## Share links and leavers (migration 023)

- Apply `supabase/migrations/023_thank_you_shares.sql`. Staff can make a private link to the notes
  they've kept, for example for a future employer. No read policies: only server code reads it, and
  managers can't see whether someone shared.
- When someone leaves, managers mark them as left on the Staff page. They stop getting new thanks,
  but keep their notes and link. "Unlink (wrong person)" is only for an invite sent to the wrong
  email.
- Add to the lawyer's review: customers' notes shown to a third party at the staff member's request,
  and whether the tip page should say so.

## Automatic checks

- Run `node --env-file=.env.production.local scripts/check-launch.mjs --test` before the test run, and
  without `--test` before the first real tip. It checks settings, every database change from 014 on,
  that public reads are closed (016), notes without a tip (020), dreams without a cost (021), kept notes (022), and the Stripe webhook. It changes
  nothing.
- It also compares the last 7 days of paid tips in Stripe with the tips GratiFi recorded. If any are
  missing, the webhook isn't delivering: check Stripe, Developers, Webhooks, recent deliveries. Make a
  test tip before the first run, or it can only warn that there's nothing to compare.
- Migration 019 only changes who can read what, so the check can't see it. Confirm it by hand.
- Run it again daily in the first week of each venue going live.
- The browser tests now check the venue, tip, thank-you and privacy pages for accessibility problems
  (faint text, missing labels). Fix any failure before release rather than turning the check off.
- Database changes can be applied from GitHub with the **Database changes** action (see
  `docs/supabase.md`). Preview first.

