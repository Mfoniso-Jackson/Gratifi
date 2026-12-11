-- The days staff open their tips page are reported only as a share of staff at each venue, and the
-- privacy notice promises they're never used to judge anyone's work. So venue owners can no longer
-- read the per-person rows directly: only GratiFi admins can, and server code shows totals.
drop policy if exists "Admins and owners read staff tip views" on public.staff_tip_views;

create policy "GratiFi admins read staff tip views"
  on public.staff_tip_views for select
  to authenticated
  using (public.is_gratifi_admin());
