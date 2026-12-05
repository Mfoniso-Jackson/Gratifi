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
