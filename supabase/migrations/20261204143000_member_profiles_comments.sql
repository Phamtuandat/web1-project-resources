-- Keep the course's users table in sync with Supabase Auth profiles.
create or replace function public.sync_member_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, name, email)
  values (new.id, nullif(trim(new.raw_user_meta_data->>'name'), ''), new.email)
  on conflict (id) do update set name = excluded.name, email = excluded.email;
  return new;
end;
$$;
revoke all on function public.sync_member_profile() from public, anon, authenticated;
create trigger sync_member_profile
after insert or update of raw_user_meta_data, email on auth.users
for each row execute function public.sync_member_profile();

insert into public.users (id, name, email)
select id, nullif(trim(raw_user_meta_data->>'name'), ''), email from auth.users
on conflict (id) do update set name = coalesce(excluded.name, users.name), email = excluded.email;

grant select (author_id) on public.information to anon, authenticated;
grant select (author_id) on public.comments to anon, authenticated;
create policy "Read blog authors and own profile" on public.users
for select to anon, authenticated using (
  id = (select auth.uid()) or
  exists (select 1 from public.information i where i.author_id = users.id) or
  exists (select 1 from public.comments c where c.author_id = users.id)
);

drop policy "Write anonymous comments" on public.comments;
revoke insert on public.comments from anon, authenticated;
revoke insert (message, blog_id) on public.comments from anon, authenticated;
grant insert (message, blog_id, author_id) on public.comments to authenticated;
create policy "Members write own comments" on public.comments
for insert to authenticated with check (
  author_id = (select auth.uid()) and length(trim(message)) between 1 and 2000
  and exists (select 1 from public.information i where i.id = comments.blog_id
    and i.category_id in (31, 32, 33, 34))
);
