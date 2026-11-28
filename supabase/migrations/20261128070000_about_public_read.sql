grant select (thumbpath) on public.information to anon, authenticated;
create policy "Read about content"
  on public.information for select to anon, authenticated
  using (category_id in (2, 4, 5));

revoke all on public.testimonials from anon, authenticated;
grant select (id, message, author_id) on public.testimonials to anon, authenticated;
create policy "Read testimonials"
  on public.testimonials for select to anon, authenticated
  using (true);

revoke all on public.users from anon, authenticated;
grant select (id, name, email) on public.users to anon, authenticated;
create policy "Read testimonial authors"
  on public.users for select to anon, authenticated
  using (exists (select 1 from public.testimonials where testimonials.author_id = users.id));
