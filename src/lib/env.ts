import 'server-only'
import { createHash } from 'node:crypto'

export const env = {
  url: (process.env.SUPABASE_URL ?? '').trim(),
  service: (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim(),
  adminEmail: (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase(),
  appUrl: (process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/+$/, ''),
  botToken: (process.env.TELEGRAM_BOT_TOKEN ?? '').trim(),
  telegramBase: (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, ''),
}
/** رمز وبهوک از خود توکن ربات ساخته می‌شود تا متغیر جداگانه‌ای لازم نباشد؛ از رویش به توکن نمی‌شود رسید. */
export const webhookSecret = env.botToken ? createHash('sha256').update(`naviq-webhook:${env.botToken}`).digest('hex') : ''

export const missingEnv = () => [
  ['SUPABASE_URL', env.url],
  ['SUPABASE_SERVICE_ROLE_KEY', env.service], ['ADMIN_EMAIL', env.adminEmail],
].filter(([, v]) => !v).map(([k]) => k)
