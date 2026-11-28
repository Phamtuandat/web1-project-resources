revoke all on public.subscriptions from anon, authenticated;
grant insert (email) on public.subscriptions to anon, authenticated;

create policy "Subscribe to newsletter"
  on public.subscriptions for insert
  to anon, authenticated
  with check (email = lower(trim(email)) and length(email) between 3 and 254);
