/** لوگوی NavIQ. رنگش با بخش عوض می‌شود: بنفش برای ناشر، فیروزه‌ای برای ادمین. motion نسخه‌ی متحرک را نشان می‌دهد. */
export function Logo({ area = 'publisher', motion }: { area?: 'publisher' | 'admin'; motion?: boolean }) {
  const tone = area === 'admin' ? 'teal' : 'purple'
  return (
    <picture className="logo">
      {motion && <source media="(prefers-reduced-motion: reduce)" srcSet={`/logo-${tone}.svg`} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/logo-${motion ? 'motion-' : ''}${tone}.svg`} alt="NavIQ" width={364} height={166} />
    </picture>
  )
}
