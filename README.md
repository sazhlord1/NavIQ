<div dir="rtl">

# NavIQ

پنل دریافت بریف پروژه‌های اسپانسری. ناشر فرم را مرحله‌ای پر می‌کند، PDF و CSV در تلگرام به دست طراح می‌رسد، طراح با دکمه‌ی داخل ربات گرید می‌دهد و گرید کنار تسک در پنل دیده می‌شود.

Next.js + Supabase (دیتابیس، ورود، فایل) + ربات تلگرام

## راه‌اندازی

### ۱) Supabase
1. یک پروژه بسازید (منطقه‌ی Frankfurt، چون `vercel.json` هم روی `fra1` است).
2. در **SQL Editor** کل فایل [`supabase/schema.sql`](supabase/schema.sql) را اجرا کنید.
3. در **Authentication > Users > Add user** حساب ادمین را با ایمیل و رمز خودتان بسازید و **Auto Confirm User** را بزنید.
4. در **Authentication > Sign In / Providers** گزینه‌ی **Allow new users to sign up** را خاموش کنید. حساب‌ها را فقط ادمین می‌سازد.

### ۲) ربات تلگرام
در تلگرام به `@BotFather` پیام `/newbot` بدهید و توکن را نگه دارید.

### ۳) Vercel
مخزن را Import کنید و این متغیرها را بگذارید (نمونه در [`.env.example`](.env.example)):

| متغیر | مقدار |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | نشانی پروژه‌ی Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | کلید anon یا publishable |
| `SUPABASE_SERVICE_ROLE_KEY` | کلید service_role یا secret؛ محرمانه |
| `ADMIN_EMAIL` | همان ایمیل ادمین در مرحله‌ی ۱ |
| `APP_URL` | نشانی نهایی سایت، مثل `https://naviq.vercel.app` |
| `TELEGRAM_BOT_TOKEN` | توکن ربات |
| `TELEGRAM_WEBHOOK_SECRET` | رشته‌ی تصادفی، دست‌کم ۱۶ حرف انگلیسی یا عدد |

بعد از هر تغییر در متغیرها باید دوباره Deploy کنید.

### ۴) وصل کردن طراح
با حساب ادمین وارد شوید، به بخش **تلگرام** بروید و سه قدم همان صفحه را انجام دهید.

## نکته‌های مهم
- پلن رایگان Vercel فقط برای استفاده‌ی شخصی و غیرتجاری است و پروژه‌ی رایگان Supabase بعد از یک هفته بی‌استفاده ماندن متوقف می‌شود.
- مرورگر فقط با دامنه‌ی خود پنل حرف می‌زند؛ تنها استثنا آپلود و دانلود فایل است که مستقیم به Supabase می‌رود. اگر آن دامنه باز نشود، بقیه‌ی فرم کار می‌کند و کاربر می‌تواند به‌جای فایل لینک بگذارد.
- لینک فایل‌های داخل PDF بدون ورود باز می‌شود تا طراح به حساب نیاز نداشته باشد. هر کس PDF را داشته باشد، به فایل‌ها هم دسترسی دارد.
- هر کسی که در گروه تلگرام طراح باشد می‌تواند گرید بدهد؛ نامش در تاریخچه ثبت می‌شود.

## نقشه‌ی کد

| فایل | کار |
|---|---|
| `src/lib/form.ts` | متن سؤال‌ها، گزینه‌ها، شرط‌ها و اعتبارسنجی |
| `src/lib/art.ts` | شکل مسکات‌ها و رنگ‌ها |
| `src/components/Logo.tsx` | جای لوگو |
| `src/components/Wizard.tsx` | فرم مرحله‌ای و ذخیره‌ی خودکار |
| `src/lib/pdf.ts` و `src/lib/export.ts` | خروجی PDF، CSV و JSON |
| `src/lib/telegram.ts` و `src/app/api/telegram` | ارسال به طراح و دکمه‌های گرید |
| `src/lib/db.ts` و `src/lib/auth.ts` | تنها لایه‌ی وصل به Supabase |

## اجرای محلی

</div>

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev
npm test
```

<div dir="rtl">

فونت: [Vazirmatn](https://github.com/rastikerdar/vazirmatn)، با مجوز OFL (`src/fonts/OFL.txt`).

</div>
