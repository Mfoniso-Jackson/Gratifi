# Supabase Migration Guide

Apply `supabase/migrations/001_initial_gratifi.sql` to create:

- `venues`
- `workers`
- `recognition_events`

The migration enables RLS. Its public read policies for active venues and workers were removed in migration 016, because they exposed every column; public pages and the public API now read on the server and show public fields only. Recognition event writes are reserved for the service role because only the verified backend should create recognition ledger entries.

Recommended production additions:

- Admin membership table if multiple venue operators need scoped access.
- Storage bucket for worker photos.
- Audit log table for admin changes.
- Scheduled job for retrying events with `anchor_status = 'retry'`.

## Applying changes from GitHub

Instead of pasting each file into the SQL editor, you can apply them with the **Database changes**
action (`.github/workflows/database-migrations.yml`). It only runs when you start it.

1. Add the `SUPABASE_DB_URL` repository secret: the "Session pooler" connection string from Supabase
   (Project settings, Database), with the password filled in.
2. If you already applied some changes by hand, run the action once in **mark-done** mode with `up_to`
   set to the last one you applied (for example `016`), so none run twice.
3. Run it in **preview** mode and read the list of changes it would make.
4. Run it in **apply** mode.
5. Run the launch check (`scripts/check-launch.mjs`) to confirm every change is in place.

