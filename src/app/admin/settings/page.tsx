import { ConnectMine } from '@/components/Admin'
import { ChatForm, ConnectBot } from '@/components/Forms'
import { Mascot } from '@/components/Mascot'
import { isMain, requireAdmin } from '@/lib/auth'
import { env } from '@/lib/env'
import { call, chatId, TelegramError } from '@/lib/telegram'

export default async function Settings() {
  const u = await requireAdmin(), main = isMain(u)
  const mine = (
    <li data-done={!!u.telegram_id}><h2>تلگرام من</h2>
      <p>{u.telegram_id ? `وصل است${u.telegram_name ? `: ${u.telegram_name}` : ''}. ` : ''}{main ? 'هر درخواست تازه همان لحظه به تلگرام شما هم می‌آید.' : 'هر تسکی که به شما ارجاع شود، همان لحظه به تلگرامتان می‌آید.'}</p>
      <ConnectMine name={u.telegram_id ? u.telegram_name ?? '' : null} /></li>)
  if (!main) return <><h1>تلگرام</h1><ol className="setup">{mine}</ol></>

  const chat = await chatId()
  let bot = '', hook = '', error = ''
  try {
    bot = (await call<{ username: string }>('getMe', {})).username
    hook = (await call<{ url: string }>('getWebhookInfo', {})).url
  } catch (e) { error = e instanceof TelegramError ? e.message : 'وضعیت ربات خوانده نشد.' }
  const on = !!hook && hook === `${env.appUrl}/api/telegram`
  return (
    <>
      <div className="page-head"><h1>تلگرام</h1><Mascot id="contact" color="cobalt" pose="wave" size={110} /></div>
      <ol className="setup">
        <li data-done={!!bot}><h2>ساخت ربات</h2>{bot ? <p>ربات <bdi dir="ltr">@{bot}</bdi> آماده است.</p> : <><p>در تلگرام به <bdi dir="ltr">@BotFather</bdi> پیام <code>/newbot</code> بدهید، توکن را در متغیر <code>TELEGRAM_BOT_TOKEN</code> روی Vercel بگذارید و دوباره Deploy کنید.</p>{error && <p className="msg msg-bad">{error}</p>}</>}</li>
        <li data-done={on}><h2>اتصال ربات به پنل</h2><p>{on ? 'دکمه‌های ربات به پنل وصل‌اند.' : 'با این کار دکمه‌های گرید و وصل‌شدن ادمین‌ها کار می‌کند.'}</p>{bot && <ConnectBot on={on} />}</li>
        {mine}
        <li data-done={!!chat}><h2>گروه مشترک طراحی (اختیاری)</h2><p>هر تسکی که ارجاع شود، یک نسخه هم به این گروه می‌رود. اگر می‌خواهید فقط به شخص ارجاع‌شده برسد، خالی بگذارید. ربات را عضو گروه کنید و همان‌جا <code dir="ltr">/start{bot && `@${bot}`}</code> بفرستید؛ شناسه‌ای که می‌دهد را اینجا بگذارید.</p><ChatForm chat={chat} /></li>
      </ol>
    </>
  )
}
