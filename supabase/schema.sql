-- NavIQ: ساختار کامل دیتابیس.
-- کل این فایل را یک بار در Supabase > SQL Editor اجرا کنید. اجرای دوباره‌اش هم بی‌خطر است.
--
-- امنیت: RLS روی همه‌ی جدول‌ها روشن است و عمداً هیچ policy ندارد؛ یعنی از مرورگر
-- به هیچ جدولی نمی‌شود رسید. فقط سرور برنامه (service role) می‌خواند و می‌نویسد و
-- مالکیت هر تسک را خودش بررسی می‌کند (src/lib/db.ts).

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  name         text not null default '',
  role         text not null default 'publisher' check (role in ('admin', 'publisher')),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz
);

-- هر تسک = یک projectId مستقل. answers نگاشت questionId به پاسخ است.
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  num          bigint generated always as identity (start with 1001),
  owner_id     uuid not null references public.profiles (id) on delete cascade,
  title        text not null default '',
  content_type text,
  deadline     text,                              -- تاریخ شمسی: 1405-10-08
  answers      jsonb not null default '{}'::jsonb,
  screen       text,                              -- آخرین صفحه‌ی فرم، برای ادامه‌دادن
  version      int  not null default 0,           -- ۰ یعنی هنوز پیش‌نویس است
  sent_at      timestamptz,
  delivery     text check (delivery in ('pending', 'ok', 'failed')),
  delivery_error text,
  tg_chat_id   text,
  tg_message_id bigint,
  outcome      text not null default 'open' check (outcome in ('open', 'success', 'fail')),
  grade        text check (grade in ('A', 'B', 'C')),
  graded_by    text,
  graded_at    timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists tasks_owner_idx on public.tasks (owner_id, updated_at desc);

-- نسخه‌ی قفل‌شده‌ی هر ارسال؛ ویرایش‌های بعدی تاریخچه را عوض نمی‌کند.
create table if not exists public.submissions (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks (id) on delete cascade,
  version    int not null,
  answers    jsonb not null,
  created_at timestamptz not null default now(),
  unique (task_id, version)
);

create table if not exists public.files (
  id             uuid primary key default gen_random_uuid(),
  task_id        uuid not null references public.tasks (id) on delete cascade,
  category       text not null,
  name           text not null,
  mime           text not null default '',
  size           bigint not null default 0,
  path           text not null unique,
  ready          boolean not null default false,  -- بعد از پایان آپلود true می‌شود
  download_token text not null unique,
  created_at     timestamptz not null default now()
);
create index if not exists files_task_idx on public.files (task_id);

create table if not exists public.activity (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  actor_label text not null default '',
  task_id     uuid references public.tasks (id) on delete set null,
  action      text not null,
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists activity_time_idx  on public.activity (created_at desc);
create index if not exists activity_actor_idx on public.activity (actor_id, created_at desc);
create index if not exists activity_task_idx  on public.activity (task_id, created_at desc);

create table if not exists public.settings (
  key   text primary key,
  value text not null default ''
);

-- ثبت ارسال در یک تراکنش. اگر نسخه عوض شده باشد (دوبار کلیک)، چیزی ثبت نمی‌شود.
create or replace function public.record_submission(p_task uuid, p_expected int)
returns int language plpgsql set search_path = '' as $$
declare v int; a jsonb;
begin
  update public.tasks
     set version = version + 1, sent_at = now(), delivery = 'pending', delivery_error = null, updated_at = now()
   where id = p_task and version = p_expected
  returning version, answers into v, a;
  if v is null then return null; end if;
  insert into public.submissions (task_id, version, answers) values (p_task, v, a);
  return v;
end $$;

alter table public.profiles    enable row level security;
alter table public.tasks       enable row level security;
alter table public.submissions enable row level security;
alter table public.files       enable row level security;
alter table public.activity    enable row level security;
alter table public.settings    enable row level security;

revoke all on public.profiles, public.tasks, public.submissions, public.files, public.activity, public.settings from anon, authenticated;
revoke execute on function public.record_submission(uuid, int) from public, anon, authenticated;
grant usage on schema public to service_role;
grant all on public.profiles, public.tasks, public.submissions, public.files, public.activity, public.settings to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.record_submission(uuid, int) to service_role;

-- فضای خصوصی فایل‌ها، سقف هر فایل ۵۰ مگابایت
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('briefs', 'briefs', false, 52428800)
    on conflict (id) do nothing;
  end if;
end $$;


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
-- نسخه ۳: چند نفر می‌توانند یک کارت را ویرایش کنند؛ rev نمی‌گذارد یکی ندانسته تغییر دیگری را پاک کند. اجرای دوباره‌اش بی‌خطر است.
alter table public.tasks add column if not exists rev text;
notify pgrst, 'reload schema';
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
