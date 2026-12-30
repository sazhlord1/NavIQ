-- نسخه ۴: ستون‌های Backlog / Doing / Done، درجه‌ی اهمیت پروژه و اجازه‌ی تعیین آن. فقط اضافه می‌کند؛ اجرای دوباره‌اش بی‌خطر است.
alter table public.profiles add column if not exists can_rank boolean not null default false;
alter table public.tasks add column if not exists priority text check (priority in ('A', 'B', 'C', 'D'));

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'tasks' and column_name = 'status') then
    alter table public.tasks add column status text not null default 'backlog' check (status in ('backlog', 'doing', 'done'));
    update public.tasks t set status = case
      when t.outcome <> 'open' then 'done'
      when t.version > 0 and exists (select 1 from public.task_assignees a where a.task_id = t.id) then 'doing'
      else 'backlog' end;
  end if;
end $$;

-- درجه‌ی اهمیت همراه خود نسخه ثبت می‌شود تا کارت همیشه با آخرین ارسال یکی باشد.
create or replace function public.record_submission(p_task uuid, p_expected int)
returns int language plpgsql set search_path = '' as $$
declare v int; a jsonb;
begin
  update public.tasks
     set version = version + 1, sent_at = now(), delivery = null, delivery_error = null, updated_at = now(),
         priority = case when answers->>'can_rank' = 'yes' and answers->>'z_priority' in ('A', 'B', 'C', 'D') then answers->>'z_priority' end
   where id = p_task and version = p_expected
  returning version, answers into v, a;
  if v is null then return null; end if;
  insert into public.submissions (task_id, version, answers) values (p_task, v, a);
  return v;
end $$;
revoke execute on function public.record_submission(uuid, int) from public, anon, authenticated;
grant execute on function public.record_submission(uuid, int) to service_role;

notify pgrst, 'reload schema';
