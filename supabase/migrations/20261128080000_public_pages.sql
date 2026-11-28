create policy "Read gallery and blog content"
  on public.information for select to anon, authenticated
  using (category_id in (18, 19, 20, 31, 32, 33, 34));

revoke all on public.categories from anon, authenticated;
grant select (id, name, type, "order") on public.categories to anon, authenticated;
create policy "Read gallery and blog categories"
  on public.categories for select to anon, authenticated
  using (type in ('gallery', 'blogs'));

revoke all on public.comments from anon, authenticated;
grant select (id, created_at, message, blog_id) on public.comments to anon, authenticated;
grant insert (message, blog_id) on public.comments to anon, authenticated;
create policy "Read comments"
  on public.comments for select to anon, authenticated using (true);
create policy "Write anonymous comments"
  on public.comments for insert to anon, authenticated
  with check (author_id is null and length(trim(message)) between 1 and 2000
    and exists (select 1 from public.information where information.id = comments.blog_id
      and information.category_id in (31, 32, 33, 34)));

revoke all on public.contacts from anon, authenticated;
grant insert (name, email, subject, message) on public.contacts to anon, authenticated;
create policy "Submit contact"
  on public.contacts for insert to anon, authenticated
  with check (length(trim(name)) between 1 and 30 and length(trim(email)) between 3 and 254
    and length(trim(subject)) between 1 and 50 and length(trim(message)) between 1 and 200);
