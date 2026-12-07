-- Pilot scorecard: the stage 1 targets, measured automatically.
-- 1. One row per staff member per day they open their tips, so we can see who reads them each week.
-- 2. The owner's answer to "Would you pay for this?", recorded on the pilot venue profile.
create table if not exists public.staff_tip_views (
  worker_id uuid not null references public.workers(id) on delete cascade,
  venue_id uuid not null references public.venues(id) on delete cascade,
  viewed_on date not null default current_date,
  primary key (worker_id, viewed_on)
);

create index if not exists staff_tip_views_venue_idx on public.staff_tip_views(venue_id, viewed_on);

alter table public.staff_tip_views enable row level security;

-- Written only by server code (service role); readable by admins and the venue's owners.
create policy "Admins and owners read staff tip views"
  on public.staff_tip_views for select
  to authenticated
  using (public.can_access_venue(venue_id));

alter table public.venues
  add column if not exists owner_would_pay text check (owner_would_pay is null or owner_would_pay in ('yes', 'no', 'unsure'));

-- 3. Hiding a rude or hurtful note: the text is removed and the time noted. The amount, the stored
--    note fingerprint and the permanent record stay, so payroll and verification still match.
alter table public.recognition_events
  add column if not exists note_hidden_at timestamptz;
