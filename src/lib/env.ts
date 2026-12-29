import 'server-only'

export const env = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
  service: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  adminEmail: (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase(),
  appUrl: (process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/+$/, ''),
  botToken: process.env.TELEGRAM_BOT_TOKEN ?? '',
  webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET ?? '',
  telegramBase: (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, ''),
}
export const missingEnv = () => [
  ['NEXT_PUBLIC_SUPABASE_URL', env.url], ['NEXT_PUBLIC_SUPABASE_ANON_KEY', env.anon],
  ['SUPABASE_SERVICE_ROLE_KEY', env.service], ['ADMIN_EMAIL', env.adminEmail],
].filter(([, v]) => !v).map(([k]) => k)
