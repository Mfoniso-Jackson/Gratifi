-- Dreams as a vision: staff can share what they're working toward without a cost. A cost (and the
-- progress bar) is only used once sponsors and the Dream Fund are switched on after legal review.
alter table public.worker_dreams alter column target_pence drop not null;
-- The existing check (target_pence > 0) still applies whenever a cost is given.
