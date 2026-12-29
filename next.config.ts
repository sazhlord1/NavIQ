import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  // pdfkit فایل‌های کمکی خودش را از node_modules می‌خواند، پس نباید باندل شود
  serverExternalPackages: ['pdfkit'],
  // فونت‌های PDF روی Vercel همراه توابع سرور فرستاده شوند
  outputFileTracingIncludes: { '/**': ['./src/fonts/*.ttf'] },
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      ],
    }]
  },
}
export default config
