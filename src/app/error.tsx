'use client'
import { Mascot } from '@/components/Mascot'
export default function Failure({ reset }: { error: Error; reset: () => void }) {
  return <main className="done"><Mascot id="timeline" color="tangerine" size={200} /><h1>صفحه باز نشد</h1><p>ارتباط با دیتابیس برقرار نیست. چند لحظه دیگر دوباره امتحان کنید.</p><button className="btn btn-go" onClick={reset}>تلاش دوباره</button></main>
}
