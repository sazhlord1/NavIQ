/**
 * تعریف کامل فرم بریف: ۱۳ دسته، صفحه‌های هر دسته، سؤال‌ها و قواعد شرطی.
 * این فایل بین مرورگر، سرور، PDF، CSV و تست‌ها مشترک است؛ برای تغییر سؤال‌ها فقط همین‌جا را عوض کنید.
 * شناسه‌ی سؤال‌ها (id) ثابت است و نباید عوض شود؛ پاسخ‌های ذخیره‌شده با همین شناسه نگه‌داری می‌شوند.
 */
import { fa, faDate, faMoney, toLatin, MONTHS, SEASONS, MONTH_PARTS } from './fa'

export type Work = { title: string; role: string; note: string }
export type Approx = {
  mode: 'month' | 'season' | 'unknown'
  year?: number
  month?: number
  part?: keyof typeof MONTH_PARTS
  season?: keyof typeof SEASONS
}
export type Dates = { production?: Approx; release?: Approx }
export type Money = { amount: string; unit: string }
export type Value = string | string[] | Dates | Money | Work[] | undefined
export type Answers = Record<string, Value>

export type Option = {
  id: string; label: string; icon: string; other?: boolean; exclusive?: boolean
  /** از فرم برداشته شده؛ فقط برای نمایش بریف‌هایی که قبلاً آن را انتخاب کرده‌اند */
  old?: boolean
  /** زیرتوضیح کوتاه داخل کارت */
  sub?: string
  /** بسترهای قابل اجرا، فقط به‌عنوان مثال */
  places?: string
  /** نام فایل لوگو در public/brands */
  logo?: string
}
export type QType =
  | 'text' | 'textarea' | 'radio' | 'checkbox' | 'tel' | 'email'
  | 'dates' | 'jdate' | 'money' | 'works' | 'files'

export type Question = {
  id: string
  type: QType
  label: string | ((a: Answers) => string)
  required?: boolean
  /** در شمارش ۲۵ سؤال اجباری، همراه این سؤال حساب می‌شود (نام و سمت = یک گروه) */
  countWith?: string
  help?: string
  placeholder?: string
  max?: number
  pick?: number
  options?: Option[] | ((a: Answers) => Option[])
  show?: (a: Answers) => boolean
  category?: FileCategory
  /** اگر جوابی نداشته باشد کمبود اطلاعات نیست؛ در درصد تکمیل حساب نمی‌شود */
  extra?: boolean
  /** پیام وقتی جواب خودکار پر شده */
  auto?: (a: Answers) => string | null
}
export type Screen = { id: string; title?: string; /** اگر باشد، عنوان همین صفحه به‌جای عنوان دسته کنار مسکات می‌آید */ intro?: string; optional?: boolean; questions: Question[] }
export type SectionColor = 'tomato' | 'tangerine' | 'sun' | 'lime' | 'leaf' | 'teal' | 'aqua' | 'cobalt' | 'grape' | 'bubble'
export type Section = {
  id: string
  title: string
  intro: string
  color: SectionColor
  optional?: boolean
  screens: Screen[]
}

export const TEXTAREA_MAX = 2000
export const MAX_WORKS = 5
export const MAX_LINKS = 10
export const MAX_FILE_BYTES = 50 * 1024 * 1024

export const FILE_CATEGORIES = {
  brand: { title: 'هویت بصری پروژه', hint: 'لوگو، پوستر، Key Visual', icon: 'palette', folder: '01_Brand_Identity' },
  images: { title: 'تصاویر پروژه و عوامل', hint: 'عکس صحنه، پشت‌صحنه، پرتره', icon: 'image', folder: '02_Project_Images' },
  trailer: { title: 'تریلر، تیزر یا Demo', hint: 'ویدیوی بزرگ‌تر از ۵۰ مگابایت را لینک بدهید', icon: 'play', folder: '03_Trailer_Demo' },
  works: { title: 'آثار قبلی', hint: 'نمونه‌کارها و لینک تماشا', icon: 'stack', folder: '04_Previous_Works' },
  analytics: { title: 'آمار و گزارش عملکرد', hint: 'اسکرین‌شات یا گزارش کانال', icon: 'chart', folder: '05_Analytics' },
  sponsorship: { title: 'مستندات و توضیحات اسپانسری', hint: 'قرارداد نمونه، پیشنهاد قبلی', icon: 'megaphone', folder: '06_Sponsorship' },
  other: { title: 'سایر فایل‌ها', hint: 'هر چیز دیگری که به کار می‌آید', icon: 'folder', folder: '07_Other_Documents' },
} as const
export type FileCategory = keyof typeof FILE_CATEGORIES

const has = (a: Answers, q: string, v: string) => {
  const x = a[q]
  return Array.isArray(x) ? (x as unknown[]).includes(v) : x === v
}
const isYT = (a: Answers) => has(a, 'q02_content_type', 'youtube')
const isSeries = (a: Answers) => has(a, 'q07_structure', 'series')
const o = (id: string, label: string, icon: string, extra?: Partial<Option>): Option => ({ id, label, icon, ...extra })
const other = (label = 'سایر') => o('other', label, 'dots', { other: true })

export type Priority = 'A' | 'B' | 'C' | 'D'
export const PRIORITY: Record<Priority, string> = { A: 'خیلی زیاد', B: 'زیاد', C: 'متوسط', D: 'کم' }
/** پرچم را فقط سرور می‌گذارد (answersOf در auth.ts)، از روی اجازه‌ای که ادمین به صاحب بریف داده است. */
const canRank = (a: Answers) => a.can_rank === 'yes'

const PLATFORMS: Option[] = [
  o('tv', 'تلویزیون', 'tv'),
  o('cinema', 'سینما', 'ticket'),
  o('vod', 'پلتفرم VOD / نمایش آنلاین', 'play'),
  o('social', 'شبکه‌های اجتماعی', 'heart'),
  o('website', 'وب‌سایت اختصاصی', 'browser'),
  o('podcast', 'پادکست‌پلتفرم‌ها', 'mic'),
  other(),
]

export const SECTIONS: Section[] = [
  {
    id: 'project', title: 'اطلاعات اصلی پروژه', color: 'tomato',
    intro: 'اول بگویید چه چیزی می‌سازید.',
    screens: [
      { id: 'project-1', questions: [
        { id: 'q01_name', type: 'text', label: 'نام پروژه', required: true, max: 120, placeholder: 'نام رسمی یا عنوان فعلی پروژه را وارد کنید.' },
        { id: 'q02_content_type', type: 'radio', label: 'نوع محتوا', required: true, options: [
          o('film', 'فیلم سینمایی', 'film'), o('short', 'فیلم کوتاه', 'clapper'), o('series', 'سریال', 'stack'),
          o('tvshow', 'برنامه تلویزیونی', 'tv'), o('talkshow', 'تاک‌شو / گفت‌وگو', 'talk'), o('contest', 'مسابقه', 'trophy'),
          o('youtube', 'محتوای یوتیوب', 'play'), o('podcast', 'پادکست', 'mic'), o('music', 'موسیقی', 'note'), other(),
        ] },
      ] },
      { id: 'project-yt', title: 'چون محتوای یوتیوب انتخاب کردید', questions: [
        { id: 'q03_yt_category', type: 'checkbox', label: 'دسته‌بندی محتوای یوتیوب', required: true, pick: 3, show: isYT, options: [
          o('fun', 'سرگرمی و چالش', 'bolt'), o('edu', 'آموزشی و تخصصی', 'cap'), o('vlog', 'ولاگ و سبک زندگی', 'camera'),
          o('interview', 'گفت‌وگو و مصاحبه', 'talk'), o('review', 'نقد و بررسی و تحلیل', 'search'), other(),
        ] },
        { id: 'q04_yt_rights', type: 'checkbox', label: 'وضعیت تولید و حقوق محتوای یوتیوب', required: true, pick: 3, show: isYT,
          help: 'مالکیت اثر، حق انتشار و حق بهره‌برداری سه چیز جدا هستند؛ داشتن یکی به معنی داشتن بقیه نیست.', options: [
          o('own', 'تولید و مالکیت محتوا با مجموعه ماست.', 'crown'),
          o('other_publisher', 'تولید با ماست، اما انتشار از طریق ناشر دیگری انجام می‌شود.', 'share'),
          o('publish_right', 'حق انتشار محتوا در اختیار مجموعه ماست.', 'rocket'),
          o('licensed', 'حقوق کپی‌رایت یا حق بهره‌برداری به ما واگذار شده است.', 'doc'),
          o('shared', 'مالکیت یا حقوق بهره‌برداری مشترک است.', 'people'),
        ] },
        { id: 'q04_note', type: 'textarea', extra: true, label: 'توضیح کوتاه درباره حقوق', show: isYT, placeholder: 'اگر نکته‌ای درباره مالکیت یا انتشار هست، اینجا بنویسید.' },
      ] },
      { id: 'project-2', questions: [
        { id: 'q05_genre', type: 'checkbox', label: 'ژانر یا موضوع اصلی پروژه', required: true, pick: 3, options: [
          o('comedy', 'کمدی', 'smile'), o('drama', 'درام', 'drop'), o('documentary', 'مستند', 'eye'), o('social', 'اجتماعی', 'people'),
          o('sport', 'ورزشی', 'ball'), o('science', 'علمی / آموزشی', 'flask'), o('lifestyle', 'سبک زندگی', 'cup'),
          o('music', 'موسیقی', 'note'), o('fun', 'سرگرمی', 'party'), other(),
        ] },
        { id: 'q06_intro', type: 'textarea', label: 'معرفی کوتاه پروژه', required: true,
          help: 'ایده اصلی، موضوع و ساختار کلی پروژه را در چند جمله توضیح دهید.',
          placeholder: 'برای مثال: یک برنامه رقابتی در حوزه آشپزی که در هر قسمت چند شرکت‌کننده با یک چالش مشخص روبه‌رو می‌شوند...' },
      ] },
      { id: 'project-3', questions: [
        { id: 'q07_structure', type: 'radio', label: 'ساختار پروژه', required: true, options: [
          o('single', 'تک‌قسمتی', 'one'), o('series', 'چندقسمتی / اپیزودیک', 'stack'),
        ] },
        { id: 'q08_duration', type: 'radio', required: true,
          label: a => isSeries(a) ? 'مدت‌زمان تقریبی هر قسمت' : 'مدت‌زمان کل اثر', options: [
          o('lt30', 'کمتر از ۳۰ دقیقه', 'pie1'), o('30_60', '۳۰ تا ۶۰ دقیقه', 'pie2'),
          o('60_90', '۶۰ تا ۹۰ دقیقه', 'pie3'), o('gt90', 'بیشتر از ۹۰ دقیقه', 'pie4'), o('unknown', 'نامشخص', 'question'),
        ] },
        { id: 'q09_episodes', type: 'radio', label: 'تعداد قسمت‌ها', required: true, show: isSeries, options: [
          o('1_6', '۱ تا ۶ قسمت', 'grid1'), o('7_12', '۷ تا ۱۲ قسمت', 'grid2'),
          o('13p', '۱۳ قسمت یا بیشتر', 'grid3'), o('unknown', 'هنوز مشخص نیست', 'question'),
        ] },
      ] },
    ],
  },
  {
    id: 'timeline', title: 'وضعیت اجرایی و زمان‌بندی', color: 'tangerine',
    intro: 'کار الان کجاست و کی به نتیجه می‌رسد؟',
    screens: [
      { id: 'timeline-1', questions: [
        { id: 'q10_stage', type: 'radio', label: 'پروژه در چه مرحله‌ای قرار دارد؟', required: true, options: [
          o('idea', 'ایده / توسعه اولیه', 'bulb'), o('writing', 'توسعه کانسپت یا نگارش', 'pencil'), o('pre', 'پیش‌تولید', 'clipboard'),
          o('ready', 'آماده شروع تولید', 'flag'), o('production', 'در حال تولید', 'camera'), o('post', 'پس‌تولید', 'scissors'),
          o('ready_release', 'آماده انتشار', 'rocket'), o('released', 'در حال انتشار / منتشرشده', 'broadcast'), other(),
        ] },
      ] },
      { id: 'timeline-2', questions: [
        { id: 'q11_dates', type: 'dates', label: 'زمان تقریبی شروع تولید و انتشار', required: true, help: 'تقریبی کافی است؛ فصل یا ماه را انتخاب کنید.' },
        { id: 'q12_dependency', type: 'radio', label: 'آیا زمان‌بندی پروژه به جذب اسپانسر وابسته است؟', required: true, options: [
          o('yes', 'بله، شروع یا ادامه پروژه به جذب اسپانسر وابسته است.', 'link'), o('partly', 'تا حدی', 'pie2'),
          o('no', 'خیر', 'cross'), o('unknown', 'مشخص نیست', 'question'),
        ] },
      ] },
    ],
  },
  {
    id: 'edge', title: 'مزیت رقابتی', color: 'lime',
    intro: 'چه چیزی این پروژه را از بقیه جدا می‌کند؟',
    screens: [
      { id: 'edge-1', questions: [
        { id: 'q13_edge', type: 'textarea', label: 'مهم‌ترین ویژگی یا تفاوت پروژه با نمونه‌های مشابه چیست؟', required: true,
          placeholder: 'برای مثال: دسترسی به چهره‌های شناخته‌شده، ایده متفاوت، ساختار اجرایی خاص یا جامعه مخاطبان مشخص...' },
      ] },
      { id: 'edge-2', questions: [
        { id: 'q14_viral', type: 'checkbox', label: 'چه عواملی می‌توانند باعث جلب توجه یا وایرال شدن این پروژه شوند؟', required: true, pick: 3, options: [
          o('trend', 'موضوع ترند یا مورد توجه روز', 'flame'), o('celebrity', 'حضور چهره یا فرد شناخته‌شده', 'star'),
          o('challenge', 'چالش، رقابت یا موقعیت غیرمنتظره', 'bolt'), o('controversy', 'موضوع جنجالی یا بحث‌برانگیز', 'exclaim'),
          o('shareable', 'سرگرمی و قابلیت انتشار گسترده', 'share'), other(), o('none', 'ظرفیت وایرال مشخصی ندارد', 'minus', { exclusive: true }),
          o('unknown', 'نامشخص', 'question', { exclusive: true }),
        ] },
      ] },
    ],
  },
  {
    id: 'audience', title: 'مخاطبان هدف', color: 'bubble',
    intro: 'این پروژه برای چه کسانی ساخته می‌شود؟',
    screens: [
      { id: 'audience-1', questions: [
        { id: 'q15_audience', type: 'checkbox', label: 'گروه اصلی مخاطبان پروژه چه کسانی هستند؟', required: true, pick: 2, options: [
          o('public', 'عموم مردم', 'people'), o('kids', 'کودکان و نوجوانان', 'balloon'),
          o('adults', 'جوانان و بزرگسالان', 'person'), o('pro', 'مخاطبان تخصصی / حرفه‌ای', 'briefcase'),
        ] },
        { id: 'q15_note', type: 'textarea', label: 'مخاطب خاص پروژه', extra: true, help: 'اگر مخاطب شما گروه مشخصی است، نامش را بنویسید و چند خط درباره‌اش توضیح بدهید.',
          placeholder: 'برای مثال: گیمرها. بیشترشان بازی‌های رقابتی آنلاین را دنبال می‌کنند، در یوتیوب و دیسکورد فعال‌اند و به تجهیزات بازی علاقه دارند.' },
        { id: 'q16_age', type: 'checkbox', label: 'محدوده سنی مخاطبان', required: true, pick: 2, options: [
          o('lt18', 'زیر ۱۸ سال', 'age1'), o('18_34', '۱۸ تا ۳۴ سال', 'age2'), o('35_54', '۳۵ تا ۵۴ سال', 'age3'), o('55p', '۵۵ سال به بالا', 'age4'),
        ] },
        { id: 'q17_market', type: 'checkbox', label: 'بازار جغرافیایی اصلی مخاطبان', required: true, pick: 2, options: [
          o('iran', 'ایران', 'pin'), o('diaspora', 'فارسی‌زبانان خارج از ایران', 'plane'), o('global', 'بازار بین‌المللی', 'globe'), o('local', 'بازار محلی / منطقه‌ای', 'home'),
          o('anywhere', 'بدون جغرافیای مشخص', 'broadcast', { exclusive: true, sub: 'برای همه زبان‌ها و همه کشورها' }),
        ] },
      ] },
    ],
  },
  {
    id: 'platforms', title: 'پلتفرم‌های انتشار', color: 'aqua',
    intro: 'مخاطب کجا پروژه را می‌بیند؟',
    screens: [
      { id: 'platforms-1', questions: [
        { id: 'q18_platforms', type: 'checkbox', label: 'پلتفرم‌های اصلی انتشار پروژه کدام‌اند؟', required: true, options: PLATFORMS },
        { id: 'q18_vod', type: 'checkbox', label: 'کدام پلتفرم نمایش آنلاین؟', show: a => has(a, 'q18_platforms', 'vod'), options: [
          o('filimo', 'فیلیمو', 'dots', { logo: 'filimo' }), o('filmnet', 'فیلم‌نت', 'dots', { logo: 'filmnet' }), o('sheyda', 'شیدا', 'dots', { logo: 'sheyda' }), o('namava', 'نماوا', 'dots', { logo: 'namava' }),
          o('bazaar', 'کافه‌بازار', 'dots', { logo: 'bazaar' }), o('myket', 'مایکت', 'dots', { logo: 'myket' }), other(),
        ] },
        { id: 'q18_social', type: 'checkbox', label: 'کدام شبکه اجتماعی؟', show: a => has(a, 'q18_platforms', 'social'), options: [
          o('youtube', 'یوتیوب', 'dots', { logo: 'youtube' }), o('instagram', 'اینستاگرام', 'dots', { logo: 'instagram' }), o('tiktok', 'تیک‌تاک', 'dots', { logo: 'tiktok' }), other(),
        ] },
        { id: 'q18_podcast', type: 'checkbox', label: 'کدام پادکست‌پلتفرم؟', show: a => has(a, 'q18_platforms', 'podcast'), options: [
          o('castbox', 'کست‌باکس', 'dots', { logo: 'castbox' }), o('spotify', 'اسپاتیفای', 'dots', { logo: 'spotify' }), o('applepodcasts', 'اپل پادکست', 'dots', { logo: 'applepodcasts' }), other(),
        ] },
        { id: 'q18_tv', type: 'text', label: 'کدام شبکه تلویزیونی؟', max: 200, show: a => has(a, 'q18_platforms', 'tv'), placeholder: 'برای مثال: شبکه نسیم' },
        { id: 'q18_site', type: 'text', label: 'نشانی وب‌سایت', max: 300, show: a => has(a, 'q18_platforms', 'website'), placeholder: 'https://' },
        { id: 'q19_main_platform', type: 'radio', label: 'مهم‌ترین پلتفرم انتشار کدام است؟', required: true,
          show: a => Array.isArray(a.q18_platforms) && a.q18_platforms.length > 0,
          options: a => PLATFORMS.filter(p => has(a, 'q18_platforms', p.id)).map(p => ({ ...p, other: false })),
          auto: a => Array.isArray(a.q18_platforms) && a.q18_platforms.length === 1 ? 'چون فقط یک پلتفرم انتخاب کرده‌اید، همان ثبت شد.' : null },
        { id: 'q20_more', type: 'checkbox', extra: true, label: 'پلتفرم‌های دیگری که امکان انتشار محتوا در آن‌ها وجود دارد', options: [
          o('possible', 'امکان انتشار در سایر پلتفرم‌ها، در صورت در اختیار داشتن حق انتشار، وجود دارد.', 'share'),
        ] },
        { id: 'q20_note', type: 'textarea', extra: true, label: 'نام یا توضیح پلتفرم‌های دیگر', show: a => has(a, 'q20_more', 'possible'), placeholder: 'نام پلتفرم‌ها یا شرایط انتشار را بنویسید.' },
      ] },
      { id: 'platforms-2', title: 'کانال یا صفحه پروژه', optional: true, questions: [
        { id: 'p_channel_name', type: 'text', label: 'نام کانال یا صفحه مشخص', max: 120 },
        { id: 'p_channel_link', type: 'text', label: 'لینک کانال یا صفحه', max: 500, placeholder: 'https://' },
        { id: 'p_channel_owner', type: 'text', label: 'مالکیت کانال یا صفحه', max: 200, placeholder: 'کانال به نام چه کسی یا چه مجموعه‌ای است؟' },
        { id: 'p_stats', type: 'textarea', label: 'آمار دنبال‌کنندگان و میانگین بازدید', placeholder: 'برای مثال: ۱۲۰ هزار دنبال‌کننده، میانگین ۴۰ هزار بازدید در هر ویدیو' },
        { id: 'p_similar', type: 'textarea', label: 'نمونه کانال‌ها یا پروژه‌های مشابه', placeholder: 'نام یا لینک چند نمونه نزدیک به این پروژه' },
        { id: 'p_repost', type: 'textarea', label: 'امکان بازنشر یا تبلیغ در پلتفرم‌های دیگر', placeholder: 'برای مثال: برش‌های کوتاه در اینستاگرام مجموعه منتشر می‌شود.' },
      ] },
    ],
  },
  {
    id: 'crew', title: 'عوامل اصلی و سوابق', color: 'grape',
    intro: 'چه کسانی پشت این کار هستند؟',
    screens: [
      { id: 'crew-1', questions: [
        { id: 'q21_director', type: 'text', label: 'نام کارگردان یا تهیه‌کننده اصلی پروژه', required: true, max: 200, placeholder: 'نام و نام خانوادگی فرد یا افراد اصلی را وارد کنید.' },
      ] },
      { id: 'crew-2', title: 'سوابق و چهره‌ها', optional: true, questions: [
        { id: 'c_works', type: 'works', label: 'آثار شاخص کارگردان / تهیه‌کننده', help: 'از مهم‌ترین شروع کنید؛ حداکثر ۵ اثر.' },
        { id: 'c_people', type: 'textarea', label: 'سایر عوامل یا چهره‌های شناخته‌شده', help: 'کسانی که بهتر است در پروپوزال برجسته شوند.', placeholder: 'نام و نقش هر نفر را در یک خط بنویسید.' },
        { id: 'c_success', type: 'textarea', label: 'نمونه‌کارهای موفق یا آمار همکاری‌های قبلی', placeholder: 'فقط آمار واقعی و قابل استناد را بنویسید.' },
      ] },
    ],
  },
  {
    id: 'sponsorship', title: 'فرصت‌های اسپانسری', color: 'leaf',
    intro: 'دست تیم طراحی برای ایده‌پردازی چقدر باز است؟',
    screens: [
      { id: 'sponsorship-1', questions: [
        { id: 'q22_creative', type: 'checkbox', label: 'چه ظرفیت‌هایی برای اجرای همکاری خلاقانه، کمپین یا محتوای مارکتینگی در کنار این پروژه وجود دارد؟', required: true,
          help: 'هر تعداد که ممکن است انتخاب کنید. بسترهای نوشته‌شده مثال‌اند؛ امکان اجرا به حقوق انتشار و قرارداد پروژه بستگی دارد.', options: [
          o('campaign', 'امکان تولید محتوای اختصاصی یا کمپین مشترک وجود دارد.', 'megaphone', { sub: 'امکان طراحی و تولید محتوای اختصاصی برای برند یا اجرای کمپین مشترک وجود دارد؛ مانند ساخت ویدئوی اختصاصی، قسمت ویژه یا محتوای تبلیغاتی مکمل.', places: 'یوتیوب، اینستاگرام، آپارات، وب‌سایت اختصاصی، تلویزیون و پلتفرم‌های VOD' }),
          o('interactive', 'امکان اجرای فعالیت تعاملی با مخاطبان وجود دارد.', 'hand', { sub: 'امکان مشارکت دادن مخاطبان در فعالیت‌های مرتبط با برند وجود دارد؛ مانند نظرسنجی، مسابقه، چالش، دریافت تجربه و نظر مخاطبان یا تولید محتوای مشارکتی (UGC).', places: 'اینستاگرام (استوری، لایو و کامنت)، یوتیوب (Community و کامنت)، تلگرام، وب‌سایت و پلتفرم‌های تعاملی اختصاصی' }),
          o('in_content', 'امکان استفاده از محصول یا خدمت در جریان محتوا وجود دارد.', 'box', { sub: 'محصول یا خدمت برند می‌تواند به‌صورت طبیعی در روند محتوا استفاده شود؛ مانند استفاده مجری یا شرکت‌کنندگان از محصول، نمایش کاربرد آن یا به‌کارگیری خدمات برند در بخشی از برنامه یا داستان.', places: 'یوتیوب، تلویزیون، VOD، اینستاگرام، آپارات و سایر بسترهای انتشار ویدئو' }),
          o('direct', 'امکان معرفی مستقیم محصول یا خدمت وجود دارد.', 'tag', { sub: 'امکان معرفی واضح و هدفمند محصول یا خدمت در محتوا وجود دارد؛ مانند توضیح ویژگی‌ها و مزایا، معرفی نام برند، ارائه پیام تبلیغاتی یا دعوت مخاطب به استفاده و خرید.', places: 'یوتیوب، اینستاگرام، آپارات، تلگرام، وب‌سایت، پادکست و تلویزیون' }),
          o('indirect', 'امکان نمایش غیرمستقیم محصول یا خدمت وجود دارد.', 'eye', { sub: 'امکان نمایش محصول یا برند بدون معرفی تبلیغاتی مستقیم وجود دارد؛ مانند قرارگیری محصول در صحنه، نمایش لوگو یا بسته‌بندی، حضور برند در پس‌زمینه یا استفاده طبیعی از محصول در موقعیت‌های محتوایی.', places: 'یوتیوب، تلویزیون، VOD، اینستاگرام، آپارات و پلتفرم‌های انتشار محتوای ویدئویی' }),
          o('unknown', 'ظرفیت همکاری خلاقانه هنوز مشخص نیست.', 'question', { sub: 'در حال حاضر شکل مشخصی برای همکاری با برند در نظر گرفته نشده است. تیم نوواک‌هاب می‌تواند با بررسی موضوع، ساختار و ظرفیت‌های پروژه، ایده‌های مناسب برای همکاری و اجرای کمپین اسپانسری را پیشنهاد دهد.', places: 'محدودیتی از پیش تعیین نشده و با توجه به ماهیت پروژه و پیشنهاد تیم نوواک‌هاب انتخاب می‌شود' }),
        ] },
      ] },
      { id: 'sponsorship-2', title: 'جزئیات بیشتر اسپانسری', optional: true, questions: [
        { id: 'q23_notes', type: 'textarea', extra: true, label: 'توضیحات یا اطلاعات تکمیلی دریافتی درباره اسپانسری',
          help: 'اگر صاحب پروژه یا ناشر توضیح، پیشنهاد یا محدودیتی درباره همکاری اسپانسری مطرح کرده است، متن آن را اینجا ثبت کنید. امکان Paste کردن متن مکالمه وجود دارد.',
          placeholder: 'متن توضیحات، پیشنهادها یا نکات مطرح‌شده در گفت‌وگو را وارد کنید...' },
        { id: 'f_sponsorship_inline', type: 'files', extra: true, category: 'sponsorship', label: 'فایل یا لینک مرتبط با اسپانسری' },
        { id: 's_limits', type: 'textarea', label: 'آیا محدودیت تبلیغاتی یا دسته‌بندی برند خاصی وجود دارد؟', placeholder: 'برای مثال: تبلیغ برندهای خوراکی ممکن نیست.' },
        { id: 's_campaign', type: 'textarea', extra: true, label: 'آیا امکان کمپین یا فعالیت تعاملی وجود دارد؟', show: a => !has(a, 'q22_creative', 'interactive') && !has(a, 'q22_creative', 'campaign'), placeholder: 'اگر ایده یا شرایطی در ذهن دارید، کوتاه بنویسید.' },
      ] },
    ],
  },
  {
    id: 'finance', title: 'پیشنهادهای اسپانسری و اطلاعات مالی', color: 'sun', optional: true,
    intro: 'هر چه می‌دانید بنویسید؛ خالی ماندنش مشکلی نیست.',
    screens: [
      { id: 'finance-1', optional: true, questions: [
        { id: 'm_need_status', type: 'radio', label: 'وضعیت مبلغ موردنیاز', options: [
          o('exact', 'مبلغ دقیق مشخص است', 'target'), o('estimate', 'تخمینی است', 'approx'), o('unknown', 'نامشخص است', 'question'), o('reviewing', 'در حال بررسی است', 'hourglass', { old: true }),
        ] },
        { id: 'm_packages', type: 'textarea', label: 'پکیج‌های هزینه‌ای', extra: true, help: 'تعریف پیش‌شرط برای هزینه‌های پروژه',
          placeholder: 'برای مثال:\nمرحله اول، قرارداد بازیگران: ۲ میلیارد تومان\nمرحله دوم، فیلم‌برداری: ۳ میلیارد تومان\nاگر کارگردان موردنظر به کار اضافه شود: ۵۰۰ میلیون تومان بیشتر' },
        { id: 'm_need', type: 'money', label: 'مبلغ موردنیاز پروژه', show: a => !!a.m_need_status && a.m_need_status !== 'unknown', help: 'یک عدد بنویسید، نه بازه. اگر سرمایه را مرحله‌ای لازم دارید، جمع کل را اینجا و سهم هر مرحله را در «پکیج‌های هزینه‌ای» بالا بنویسید.' },
        { id: 'm_funding', type: 'radio', label: 'وضعیت تأمین سرمایه', options: [
          o('full', 'کاملاً تأمین شده', 'pie4'), o('partial', 'بخشی تأمین شده', 'pie2'), o('none', 'تأمین نشده', 'pie0'), o('unknown', 'نامشخص', 'question'),
        ] },
        { id: 'm_funded', type: 'money', label: 'مبلغ تأمین‌شده', show: a => a.m_funding === 'full' || a.m_funding === 'partial' },
      ] },
      { id: 'finance-2', optional: true, questions: [
        { id: 'm_multi', type: 'radio', label: 'آیا امکان جذب چند اسپانسر وجود دارد؟', options: [
          o('yes', 'بله', 'check'), o('no', 'خیر', 'cross'), o('negotiable', 'قابل مذاکره', 'talk'), o('unknown', 'نامشخص', 'question'),
        ] },
        { id: 'm_support', type: 'checkbox', label: 'نوع حمایت قابل پذیرش', options: [
          o('cash', 'نقدی', 'coin'), o('product', 'محصول', 'box'), o('service', 'خدمات یا تجهیزات', 'wrench'), o('mixed', 'ترکیبی', 'plus'), o('negotiable', 'قابل مذاکره', 'talk'),
        ] },
        { id: 'm_support_note', type: 'textarea', show: a => ['product', 'service', 'mixed'].some(x => has(a, 'm_support', x)),
          label: a => `دقیقاً چه ${[has(a, 'm_support', 'product') && 'محصولی', has(a, 'm_support', 'service') && 'خدمات یا تجهیزاتی', has(a, 'm_support', 'mixed') && 'ترکیبی'].filter(Boolean).join(' و چه ')} نیاز دارید؟`,
          placeholder: 'برای مثال: دو دوربین سینمایی برای ۲۰ روز، لباس بازیگران یا ۵۰ درصد نقدی و بقیه محصول' },
      ] },
    ],
  },
  {
    id: 'rights', title: 'حقوق و مجوزهای انتشار', color: 'teal', optional: true,
    intro: 'مالکیت، مجوز و محدودیت‌ها، به زبان خودتان.',
    screens: [
      { id: 'rights-1', optional: true, questions: [
        { id: 'r_ownership', type: 'textarea', label: 'مالکیت حقوق پروژه', help: 'مالک اثر یا حقوق اصلی پروژه چه شخص یا مجموعه‌ای است و چه اختیاراتی در اختیار دارد؟',
          placeholder: 'برای مثال: مالکیت اثر متعلق به شرکت ... است و حقوق بهره‌برداری تجاری در اختیار تهیه‌کننده قرار دارد.' },
        { id: 'r_permits', type: 'textarea', label: 'مجوزهای انتشار', help: 'وضعیت مجوز انتشار پروژه در پلتفرم‌ها یا رسانه‌های موردنظر را توضیح دهید.',
          placeholder: 'برای مثال: مجوز انتشار در پلتفرم اصلی دریافت شده و انتشار در سایر رسانه‌ها نیازمند هماهنگی است.' },
        { id: 'r_limits', type: 'textarea', label: 'محدودیت‌ها و تعهدات حقوقی', help: 'هرگونه محدودیت یا تعهد مرتبط با تبلیغات، اسپانسرینگ، بازنشر یا استفاده تجاری را ذکر کنید.',
          placeholder: 'برای مثال: همکاری با برندهای رقیب در دسته ... مجاز نیست یا استفاده تبلیغاتی از برخی تصاویر نیازمند مجوز جداگانه است.' },
      ] },
    ],
  },
  {
    id: 'deadline', title: 'آخرین مهلت تحویل پروپوزال', color: 'cobalt',
    intro: 'طراح باید تا چه روزی کار را برساند؟',
    screens: [
      { id: 'deadline-1', questions: [
        { id: 'q_deadline', type: 'jdate', label: 'آخرین مهلت تحویل پروپوزال چه تاریخی است؟', required: true },
      ] },
    ],
  },
  {
    id: 'contact', title: 'راه‌های ارتباطی', color: 'bubble',
    intro: 'اگر سؤالی پیش آمد، با چه کسی حرف بزنیم؟',
    screens: [
      { id: 'contact-1', questions: [
        { id: 'q24_contact_name', type: 'text', label: 'نام فرد پاسخ‌گو', required: true, max: 120 },
        { id: 'q25_contact_role', type: 'text', label: 'سمت فرد پاسخ‌گو', required: true, countWith: 'q24_contact_name', max: 120, placeholder: 'برای مثال: مدیر تولید' },
        { id: 'q26_phone', type: 'tel', label: 'شماره تماس', required: true, max: 30, placeholder: '۰۹۱۲۳۴۵۶۷۸۹' },
        { id: 'q27_email', type: 'email', label: 'ایمیل', required: true, max: 200, placeholder: 'name@example.com' },
        { id: 'k_alt', type: 'text', extra: true, label: 'راه ارتباطی جایگزین', max: 200, placeholder: 'آیدی تلگرام، شماره دوم یا هر راه دیگر' },
      ] },
    ],
  },
  {
    id: 'files', title: 'فایل‌ها و مستندات موجود', color: 'tangerine', optional: true,
    intro: 'هر چه به طراح کمک می‌کند اینجا بگذارید.',
    screens: [
      { id: 'files-1', optional: true, questions: (Object.keys(FILE_CATEGORIES) as FileCategory[]).map(c => ({
        id: `f_${c}`, type: 'files' as const, category: c, extra: c === 'other' || c === 'sponsorship', label: FILE_CATEGORIES[c].title, help: FILE_CATEGORIES[c].hint,
      })) },
    ],
  },
  {
    id: 'extra', title: 'موارد اختیاری', color: 'grape', optional: true,
    intro: 'چیزی جا مانده؟ اینجا جایش است.',
    screens: [
      { id: 'extra-1', optional: true, questions: [
        { id: 'x_notes', type: 'textarea', extra: true, label: 'توضیحات تکمیلی صاحب پروژه' },
        { id: 'x_link', type: 'text', extra: true, label: 'لینک یا مرجع تکمیلی', max: 500, placeholder: 'https://' },
        { id: 'x_tips', type: 'textarea', extra: true, label: 'هر نکته‌ای که برای درک بهتر پروژه یا آماده‌سازی پروپوزال لازم است' },
      ] },
      { id: 'priority', title: 'میزان اهمیت پروژه', intro: 'به طراح بگویید این کار چقدر در اولویت است.', questions: [
        { id: 'z_priority', type: 'radio', label: 'این پروژه چقدر اهمیت دارد؟', required: true, extra: true, show: canRank, help: 'این درجه روی کارت تسک می‌آید و طراح آن را می‌بیند.',
          options: (Object.keys(PRIORITY) as Priority[]).map(k => o(k, `${PRIORITY[k]} (${k})`, `letter${k}`)) },
        { id: 'z_priority_note', type: 'textarea', label: 'توضیح درباره اهمیت پروژه', extra: true, show: canRank, placeholder: 'چرا این درجه را انتخاب کردید؟ طراح باید چه چیزی را بداند؟' },
      ] },
    ],
  },
]

export const QUESTIONS: Question[] = SECTIONS.flatMap(s => s.screens.flatMap(x => x.questions))
/** شناسه‌ی ۲۵ سؤال اجباری اصلی، بدون درجه‌ی اهمیت؛ تعدادش در tests/form.test.ts کنترل می‌شود. */
export const REQUIRED_IDS = QUESTIONS.filter(q => q.required && !q.countWith && q.id !== 'z_priority').map(q => q.id)

export const labelOf = (q: Question, a: Answers) => typeof q.label === 'function' ? q.label(a) : q.label
export const optionsOf = (q: Question, a: Answers) => typeof q.options === 'function' ? q.options(a) : q.options ?? []
export const isVisible = (q: Question, a: Answers) => !q.show || q.show(a)
export const otherKey = (id: string) => `${id}__other`
export const linksKey = (c: FileCategory) => `links_${c}`
export const visibleScreens = (a: Answers) =>
  SECTIONS.flatMap((section, sectionIndex) => section.screens
    .filter(s => s.questions.some(q => isVisible(q, a)))
    .map(screen => ({ screen, section, sectionIndex })))

export function safeUrl(raw: string): string | null {
  const s = raw.trim()
  if (!s || /\s/.test(s)) return null
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[\w.-]+:\d/.test(s) ? s : `https://${s}`)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') ? u.href : null
  } catch { return null }
}

const str = (v: Value) => typeof v === 'string' ? v.trim() : ''
const approxOk = (x?: Approx) => !!x && (x.mode === 'unknown' || (!!x.year && (x.mode === 'season' ? !!x.season : !!x.month)))

/** خطای یک سؤال، یا null. سؤال‌های اختیاری و پنهان هیچ‌وقت خطا نمی‌دهند. */
export function errorOf(q: Question, a: Answers): string | null {
  if (!q.required || !isVisible(q, a)) return null
  const v = a[q.id]
  switch (q.type) {
    case 'radio':
    case 'checkbox': {
      const ids = (Array.isArray(v) ? v as string[] : v ? [v as string] : []).filter(x => optionsOf(q, a).some(p => p.id === x))
      if (!ids.length) return q.type === 'radio' ? 'یکی از گزینه‌ها را انتخاب کنید.' : 'دست‌کم یک گزینه را انتخاب کنید.'
      if (optionsOf(q, a).some(p => p.other && ids.includes(p.id)) && !str(a[otherKey(q.id)])) return 'برای «سایر» یک توضیح کوتاه بنویسید.'
      return null
    }
    case 'dates': {
      const d = (v ?? {}) as Dates
      if (!approxOk(d.production)) return 'زمان شروع تولید را مشخص کنید یا «هنوز مشخص نیست» را بزنید.'
      if (!approxOk(d.release)) return 'زمان شروع انتشار را مشخص کنید یا «هنوز مشخص نیست» را بزنید.'
      return null
    }
    case 'jdate': return /^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? null : 'یک روز را از تقویم انتخاب کنید.'
    case 'tel': return /^\+?\d{8,15}$/.test(toLatin(str(v)).replace(/[\s()-]/g, '')) ? null : str(v) ? 'شماره کامل نیست؛ مثل ۰۹۱۲۳۴۵۶۷۸۹ وارد کنید.' : 'شماره تماس را وارد کنید.'
    case 'email': return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(str(v)) ? null : str(v) ? 'ایمیل درست نیست؛ مثل name@example.com وارد کنید.' : 'ایمیل را وارد کنید.'
    default: return str(v) ? null : 'این مورد را پر کنید.'
  }
}

export function errorsIn(questions: Question[], a: Answers): Record<string, string> {
  const e: Record<string, string> = {}
  for (const q of questions) { const m = errorOf(q, a); if (m) e[q.id] = m }
  return e
}

export function progressOf(a: Answers) {
  const active = QUESTIONS.filter(q => q.required && isVisible(q, a))
  const counted = active.filter(q => !q.countWith)
  // q19 قبل از انتخاب پلتفرم پنهان است ولی جزو مسیر اجباری حساب می‌شود
  const total = counted.length + (counted.some(q => q.id === 'q19_main_platform') ? 0 : 1)
  const done = counted.filter(q => active.filter(x => x === q || x.countWith === q.id).every(x => !errorOf(x, a))).length
  return { total, done, percent: Math.round(done / total * 100) }
}

/** پلتفرم اصلی را وقتی فقط یکی انتخاب شده خودکار پر می‌کند و انتخاب ناسازگار را پاک می‌کند. */
export function normalize(a: Answers): Answers {
  const p = Array.isArray(a.q18_platforms) ? a.q18_platforms as string[] : []
  const main = a.q19_main_platform as string | undefined
  const next = p.length === 1 ? p[0] : main && p.includes(main) ? main : undefined
  return next === main ? a : { ...a, q19_main_platform: next }
}

/** ورودی خام را به پاسخ‌های مجاز تبدیل می‌کند؛ کلید یا گزینه‌ی ناشناخته دور ریخته می‌شود. روی سرور هم اجرا می‌شود. */
export function sanitize(input: unknown): Answers {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const out: Answers = {}
  const text = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/\u0000/g, '').slice(0, max) : ''
  const int = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined
  const approx = (v: unknown): Approx | undefined => {
    const x = (v ?? {}) as Record<string, unknown>
    if (x.mode === 'unknown') return { mode: 'unknown' }
    if (x.mode === 'season') return { mode: 'season', year: int(x.year, 1300, 1500), season: typeof x.season === 'string' && x.season in SEASONS ? x.season as Approx['season'] : undefined }
    if (x.mode === 'month') return { mode: 'month', year: int(x.year, 1300, 1500), month: int(x.month, 1, 12), part: typeof x.part === 'string' && x.part in MONTH_PARTS ? x.part as Approx['part'] : undefined }
  }
  if (raw.can_rank === 'yes') out.can_rank = 'yes'
  for (const q of QUESTIONS) {
    if (q.id.startsWith('z_priority') && !out.can_rank) continue
    const v = raw[q.id]
    if (q.type === 'files') {
      const k = linksKey(q.category!)
      const l = Array.isArray(raw[k]) ? (raw[k] as unknown[]).map(x => safeUrl(text(x, 1000))).filter((x): x is string => !!x).slice(0, MAX_LINKS) : []
      if (l.length) out[k] = l
      continue
    }
    if (q.type === 'radio' || q.type === 'checkbox') {
      const all = q.id === 'q19_main_platform' ? PLATFORMS : optionsOf(q, {})
      if (q.type === 'radio') { if (typeof v === 'string' && all.some(p => p.id === v)) out[q.id] = v }
      else if (Array.isArray(v)) {
        let ids = [...new Set(v as string[])].filter(x => all.some(p => p.id === x))
        const ex = ids.find(x => all.find(p => p.id === x)!.exclusive)
        if (ex) ids = [ex]
        ids = ids.slice(0, q.pick ?? 99)
        if (ids.length) out[q.id] = ids
      }
      const t = text(raw[otherKey(q.id)], TEXTAREA_MAX)
      if (t && all.some(p => p.other)) out[otherKey(q.id)] = t
      continue
    }
    if (v == null) continue
    if (q.type === 'dates') {
      const d = v as Record<string, unknown>
      const production = approx(d.production), release = approx(d.release)
      if (production || release) out[q.id] = { production, release }
    } else if (q.type === 'money') {
      const m = v as Record<string, unknown>
      const amount = toLatin(text(m.amount, 24)).replace(/\D/g, '')
      if (amount) out[q.id] = { amount, unit: text(m.unit, 10) in UNITS ? text(m.unit, 10) : 'toman' }
    } else if (q.type === 'works') {
      const w = (Array.isArray(v) ? v : []).slice(0, MAX_WORKS).map(x => ({ title: text(x?.title, 200), role: text(x?.role, 120), note: text(x?.note, 500) }))
      if (w.length) out[q.id] = w
    } else {
      const t = text(v, q.type === 'textarea' ? TEXTAREA_MAX : q.max ?? 200)
      if (t) out[q.id] = t
    }
  }
  return normalize(out)
}

export const UNITS: Record<string, string> = { toman: 'تومان', rial: 'ریال', usd: 'دلار', eur: 'یورو' }

const approxText = (x?: Approx) => {
  if (!x || !approxOk(x)) return 'ثبت نشده'
  if (x.mode === 'unknown') return 'هنوز مشخص نیست'
  if (x.mode === 'season') return `${SEASONS[x.season!]} ${fa(x.year!)}`
  const part = x.part && x.part !== 'any' ? `${MONTH_PARTS[x.part]} ` : ''
  return `${part}${MONTHS[x.month! - 1]} ${fa(x.year!)}`
}

/** متن فارسی پاسخ برای خلاصه، PDF و CSV؛ اگر پاسخی نیست null. */
export function answerText(q: Question, a: Answers): string | null {
  const v = a[q.id]
  switch (q.type) {
    case 'radio':
    case 'checkbox': {
      const ids = Array.isArray(v) ? v as string[] : v ? [v as string] : []
      const t = optionsOf(q, a).filter(p => ids.includes(p.id)).map(p => {
        const extra = str(a[otherKey(p.id === 'other' && q.id === 'q19_main_platform' ? 'q18_platforms' : q.id)])
        return p.id === 'other' && extra ? `${p.label}: ${extra}` : p.label
      })
      return t.length ? t.join(t.some(x => x.endsWith('.')) ? '\n' : '، ') : null
    }
    case 'dates': {
      if (!v) return null
      const d = v as Dates
      return `شروع تولید: ${approxText(d.production)}\nشروع انتشار: ${approxText(d.release)}`
    }
    case 'jdate': return str(v) ? faDate(str(v)) : null
    case 'money': { const m = v as Money | undefined; return m?.amount ? `${faMoney(m.amount)} ${UNITS[m.unit]}` : null }
    case 'works': {
      const w = ((v ?? []) as Work[]).filter(x => x.title.trim() || x.role.trim() || x.note.trim())
      return w.length ? w.map((x, i) => `${fa(i + 1)}. ${[x.title, x.role, x.note].map(s => s.trim()).filter(Boolean).join('، ')}`).join('\n') : null
    }
    case 'files': { const l = a[linksKey(q.category!)] as string[] | undefined; return l?.length ? l.join('\n') : null }
    default: return str(v) || null
  }
}
