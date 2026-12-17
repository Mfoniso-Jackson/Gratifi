-- "Keep this one": a staff member stars a note that meant something to them. The first piece of a
-- private gratitude journal that belongs to the worker. Each row points at either a tip's note or a
-- note sent without a tip, and goes when that note is deleted.
create table if not exists public.kept_notes (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(id) on delete cascade,
  recognition_event_id uuid references public.recognition_events(id) on delete cascade,
  note_id uuid references public.thank_you_notes(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((recognition_event_id is null) <> (note_id is null))
);

create unique index if not exists kept_notes_tip_idx on public.kept_notes(worker_id, recognition_event_id) where recognition_event_id is not null;
create unique index if not exists kept_notes_note_idx on public.kept_notes(worker_id, note_id) where note_id is not null;

-- Private to the staff member. No policies: only server code (service role) reads or writes it, for
-- that staff member's own page. Managers and venue owners can't see which notes someone kept.
alter table public.kept_notes enable row level security;
