import { ChatForm, ConnectBot } from '@/components/Forms'
import { Mascot } from '@/components/Mascot'
import { requireAdmin } from '@/lib/auth'
import { env } from '@/lib/env'
import { call, chatId, TelegramError } from '@/lib/telegram'

export default async function Settings() {
  await requireAdmin()
  const chat = await chatId()
  let bot = '', hook = '', error = ''
  try {
    bot = (await call<{ username: string }>('getMe', {})).username
    hook = (await call<{ url: string }>('getWebhookInfo', {})).url
  } catch (e) { error = e instanceof TelegramError ? e.message : 'وضعیت ربات خوانده نشد.' }
  const on = !!hook && hook === `${env.appUrl}/api/telegram`
  return (
    <>
      <div className="page-head"><h1>وصل کردن تلگرام طراح</h1><Mascot id="contact" color="cobalt" pose="wave" size={110} /></div>
      <ol className="setup">
        <li data-done={!!bot}><h2>ساخت ربات</h2>{bot ? <p>ربات <bdi dir="ltr">@{bot}</bdi> آماده است.</p> : <><p>در تلگرام به <bdi dir="ltr">@BotFather</bdi> پیام <code>/newbot</code> بدهید، توکن را در متغیر <code>TELEGRAM_BOT_TOKEN</code> روی Vercel بگذارید و دوباره Deploy کنید.</p>{error && <p className="msg msg-bad">{error}</p>}</>}</li>
        <li data-done={on}><h2>اتصال ربات به پنل</h2><p>{on ? 'دکمه‌های گرید داخل ربات به پنل وصل‌اند.' : 'با این کار دکمه‌های گرید داخل ربات کار می‌کنند.'}</p>{bot && <ConnectBot on={on} />}</li>
        <li data-done={!!chat}><h2>مقصد بریف‌ها</h2><p>ربات را عضو گروه طراحی کنید (یا طراح خودش به ربات پیام بدهد) و همان‌جا <code dir="ltr">/start{bot && `@${bot}`}</code> بفرستید. ربات یک شناسه می‌دهد؛ آن را اینجا بگذارید.</p><ChatForm chat={chat} /></li>
      </ol>
    </>
  )
}
