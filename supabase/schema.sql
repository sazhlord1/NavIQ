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

notify pgrst, 'reload schema';
