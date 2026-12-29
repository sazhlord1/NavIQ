-- نسخه ۲: ثبت‌نام آزاد، چند ادمین، ارجاع، اعلان و گرید خودکار. چیزی را پاک نمی‌کند و اجرای دوباره‌اش بی‌خطر است.
alter table public.profiles add column if not exists telegram_id   text unique;
alter table public.profiles add column if not exists telegram_name text;
alter table public.profiles add column if not exists tg_link_token text unique;

alter table public.tasks add column if not exists score        numeric(5,1);
alter table public.tasks add column if not exists score_detail jsonb;
alter table public.tasks add column if not exists auto_grade   text check (auto_grade in ('A', 'B', 'C'));

-- ارجاع تسک به ادمین‌ها. ادمین اصلی همه‌ی تسک‌ها را بدون ارجاع می‌بیند.
create table if not exists public.task_assignees (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references public.tasks (id) on delete cascade,
  admin_id    uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (task_id, admin_id)
);
create index if not exists task_assignees_admin_idx on public.task_assignees (admin_id);

-- هر پیام تلگرام: برای دوباره نفرستادن و به‌روزکردن گرید زیر همان پیام
create table if not exists public.deliveries (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks (id) on delete cascade,
  version    int  not null,
  chat_id    text not null,
  message_id bigint not null,
  created_at timestamptz not null default now(),
  unique (task_id, version, chat_id)
);

create table if not exists public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  task_id    uuid references public.tasks (id) on delete cascade,
  kind       text not null,
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index if not exists notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

-- از این نسخه، ثبت فرم به معنی ارسال به تلگرام نیست؛ delivery تا زمان ارجاع خالی می‌ماند.
create or replace function public.record_submission(p_task uuid, p_expected int)
returns int language plpgsql set search_path = '' as $$
declare v int; a jsonb;
begin
  update public.tasks
     set version = version + 1, sent_at = now(), delivery = null, delivery_error = null, updated_at = now()
   where id = p_task and version = p_expected
  returning version, answers into v, a;
  if v is null then return null; end if;
  insert into public.submissions (task_id, version, answers) values (p_task, v, a);
  return v;
end $$;

alter table public.task_assignees enable row level security;
alter table public.deliveries     enable row level security;
alter table public.notifications  enable row level security;
revoke all on public.task_assignees, public.deliveries, public.notifications from anon, authenticated;
revoke execute on function public.record_submission(uuid, int) from public, anon, authenticated;
grant all on public.task_assignees, public.deliveries, public.notifications to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.record_submission(uuid, int) to service_role;

notify pgrst, 'reload schema';
