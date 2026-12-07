-- Customers have no account, so before we send or delete a tip note we check they paid for it.
-- They give the last 4 digits of the card they paid with; an admin's page compares them with
-- the card Stripe holds for each matching tip. Only the 4 digits are stored, never a full number.
alter table public.data_requests
  add column if not exists card_last4 text check (card_last4 is null or card_last4 ~ '^[0-9]{4}$');
