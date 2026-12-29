import Link from 'next/link'
import { Mascot } from '@/components/Mascot'
export default function NotFound() {
  return <main className="done"><Mascot id="deadline" color="cobalt" size={200} /><h1>این صفحه پیدا نشد</h1><p>شاید تسک حذف شده یا متعلق به حساب دیگری است.</p><Link className="btn btn-go" href="/">صفحه اصلی</Link></main>
}
