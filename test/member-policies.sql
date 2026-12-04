-- Run with: supabase db query --remote --file test/member-policies.sql --yes
-- All fixtures are rolled back.
begin;
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-000000000021', 'web1-check@example.invalid', '{"name":"Profile check"}');
do $$ begin
  if not exists (select 1 from public.users where id = '00000000-0000-4000-8000-000000000021' and name = 'Profile check') then
    raise exception 'Signup did not create a public profile';
  end if;
end $$;
update auth.users set raw_user_meta_data = '{"name":"Updated profile"}'
where id = '00000000-0000-4000-8000-000000000021';
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000021', true);
set local role authenticated;
do $$ declare blog bigint; begin
  if not exists (select 1 from public.users where id = auth.uid() and name = 'Updated profile') then
    raise exception 'Profile update was not synced';
  end if;
  select id into strict blog from public.information where category_id in (31,32,33,34) limit 1;
  insert into public.comments (blog_id, message, author_id) values (blog, 'Course verification', auth.uid());
  begin
    insert into public.comments (blog_id, message, author_id) values (blog, 'Spoofed author', null);
    raise exception 'Spoofed comment should have been rejected';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set local role anon;
do $$ begin
  begin
    insert into public.comments (blog_id, message) values (35, 'Anonymous comment');
    raise exception 'Anonymous comment should have been rejected';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
rollback;
