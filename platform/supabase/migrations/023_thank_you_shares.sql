-- A staff member's share link: a private, unguessable link that shows the notes they've kept
-- ("Keep this one", migration 022) to anyone they choose, such as a future employer. One row per
-- worker record the link covers, so a person who works at two venues shares both with one link.
-- The link stays theirs when they leave a venue, and they can switch it off at any time.
create table if not exists public.thank_you_shares (
  id uuid primary key default gen_random_uuid(),
  token text not null,
  worker_id uuid not null references public.workers(id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (token, worker_id)
);

create index if not exists thank_you_shares_token_idx on public.thank_you_shares(token);
create index if not exists thank_you_shares_worker_idx on public.thank_you_shares(worker_id);

-- Private to the staff member. No policies: only server code (service role) reads or writes it.
-- Managers and venue owners can't see whether someone shared their notes or with whom.
alter table public.thank_you_shares enable row level security;
