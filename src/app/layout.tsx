import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Eyes } from '@/components/Eyes'
import './globals.css'

const vazir = localFont({ src: '../fonts/Vazirmatn.woff2', weight: '100 900', display: 'swap', variable: '--vazir' })
export const metadata: Metadata = { title: { default: 'NavIQ', template: '%s | NavIQ' }, description: 'ثبت بریف پروژه و ارسال برای طراح', robots: { index: false } }
export const viewport: Viewport = { themeColor: '#211B26', colorScheme: 'dark', width: 'device-width', initialScale: 1 }

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="fa" dir="rtl" className={vazir.variable}><body>{children}<Eyes /></body></html>
}
