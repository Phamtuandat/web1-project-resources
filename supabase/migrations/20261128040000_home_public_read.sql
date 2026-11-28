revoke all on public.information from anon, authenticated;
grant select (id, created_at, title, imagepath, summary, category_id)
  on public.information to anon, authenticated;

create policy "Read home content"
  on public.information for select
  to anon, authenticated
  using (category_id in (1, 3));
