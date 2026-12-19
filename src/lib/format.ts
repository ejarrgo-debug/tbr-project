import type { Lang } from '../i18n/ui';

// Arabic dates use Arabic month names with Western digits (nu-latn), as is common in the UAE.
const locale = (lang: Lang) => (lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');

export const fmtDate = (d: Date, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }, lang: Lang = 'en') =>
  new Intl.DateTimeFormat(locale(lang), { ...opts, timeZone: 'Asia/Dubai' }).format(d);

const status = {
  en: { upcoming: 'Upcoming', announced: 'Announced', live: 'Live now', past: 'Completed' },
  ar: { upcoming: 'قادمة', announced: 'معلنة', live: 'مباشر الآن', past: 'انتهت' },
} as const;
export const statusText = (s: string, lang: Lang = 'en') => (status[lang] as Record<string, string>)[s] ?? s;
/** @deprecated use statusText */
export const statusLabel: Record<string, string> = status.en;

const tiers = {
  en: {} as Record<string, string>,
  ar: { 'Open Trial': 'تجربة مفتوحة', 'City Circuit': 'جولة المدن', 'National Championship': 'البطولة الوطنية', International: 'دولية', Exhibition: 'استعراضية' } as Record<string, string>,
};
export const tierText = (t: string, lang: Lang = 'en') => tiers[lang][t] ?? t;

export const eventWhen = (e: { date?: Date; dateLabel?: string }, lang: Lang = 'en') =>
  e.date
    ? fmtDate(e.date, { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' }, lang)
    : e.dateLabel ?? (lang === 'ar' ? 'الموعد يُعلن لاحقًا' : 'Date to be announced');

const cats = {
  en: {} as Record<string, string>,
  ar: { Announcement: 'إعلان', Organization: 'المنظمة', Events: 'البطولات', Partnerships: 'الشراكات', Media: 'الإعلام' } as Record<string, string>,
};
export const catText = (c: string, lang: Lang = 'en') => cats[lang][c] ?? c;
