-- نسخه ۳: چند نفر می‌توانند یک کارت را ویرایش کنند؛ rev نمی‌گذارد یکی ندانسته تغییر دیگری را پاک کند. اجرای دوباره‌اش بی‌خطر است.
alter table public.tasks add column if not exists rev text;
notify pgrst, 'reload schema';
