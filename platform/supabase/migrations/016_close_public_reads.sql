-- Close the public read policies from migration 001.
--
-- "Public can read active venues" and "Public can read active workers" let anyone holding the public
-- (anon) key read every column of an active venue or staff row straight from the Supabase API. Since
-- then venues has gained contact details, feedback notes, referral codes and Stripe account fields,
-- and workers has gained a sign-in user id. RLS controls rows, not columns, so these policies exposed
-- all of it.
--
-- The app never reads these tables with the public key: tip pages, venue pages and the public API
-- read on the server with the service role and choose the columns they show. So the policies are
-- dropped, not narrowed. Signed-in admins, venue owners and staff keep their own policies
-- (migrations 003 and 006).
drop policy if exists "Public can read active venues" on public.venues;
drop policy if exists "Public can read active workers" on public.workers;
