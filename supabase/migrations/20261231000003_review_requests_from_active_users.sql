-- Closing or reopening a referral inserts a review request from inside
-- apply_referral_lifecycle_action, which runs as the signed-in volunteer.
-- Without this policy the insert is refused by row-level security and the
-- volunteer's closure fails with "new row violates row-level security policy
-- for table review_requests". A volunteer may create a request for review;
-- only a System Lead may decide one.
create policy "active users request review"
on public.review_requests for insert to authenticated
with check (public.is_active_user());
