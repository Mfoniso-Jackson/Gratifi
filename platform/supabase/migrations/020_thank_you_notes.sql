-- Notes without a tip: a customer can thank someone in words alone. No money moves, so these never go
-- through Stripe, payroll or the permanent record. They're kept apart from recognition_events, which
-- stay one row per paid tip.
create table if not exists public.thank_you_notes (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  worker_id uuid not null references public.workers(id) on delete cascade,
  message text not null check (char_length(message) between 2 and 280),
  created_at timestamptz not null default now()
);

create index if not exists thank_you_notes_worker_idx on public.thank_you_notes(worker_id, created_at desc);
create index if not exists thank_you_notes_venue_idx on public.thank_you_notes(venue_id, created_at desc);

alter table public.thank_you_notes enable row level security;

-- Written and deleted only by server code (service role). Admins and the venue's owners can read them.
-- Hiding a note deletes it: with no payment attached, nothing else needs to match it.
create policy "Admins and owners read thank-you notes"
  on public.thank_you_notes for select
  to authenticated
  using (public.can_access_venue(venue_id));
