/**
 * TBR i18n: English (default, at /) and Arabic (right-to-left, at /ar/).
 *
 * Page copy lives next to each page in a `T = { en, ar }` dictionary, so a
 * writer can edit both languages side by side. Strings shared by many pages
 * (navigation, header, footer, buttons) live here.
 */
export type Lang = 'en' | 'ar';
export const langs: Lang[] = ['en', 'ar'];

export function langFromUrl(url: URL): Lang {
  return url.pathname === '/ar' || url.pathname.startsWith('/ar/') ? 'ar' : 'en';
}

/** Prefix an internal path for a language: l('/events/', 'ar') → '/ar/events/'. */
export function l(path: string, lang: Lang) {
  if (lang === 'en' || /^(https?:|mailto:|tel:|#)/.test(path)) return path;
  return path === '/' ? '/ar/' : `/ar${path}`;
}

/** The same page in the other language. */
export function switchPath(url: URL, to: Lang) {
  const p = url.pathname.replace(/^\/ar(?=\/|$)/, '') || '/';
  return l(p, to);
}

/** Western digits are used in both languages (common in UAE sport branding). */
export const pad = (n: number, size = 2) => String(n).padStart(size, '0');

export const ui = {
  en: {
    dir: 'ltr',
    langName: 'English',
    other: 'عربي',
    otherLabel: 'Arabic version',
    skip: 'Skip to content',
    home: 'TBR — Trial By Rim, home',
    nav: [
      { href: '/', label: 'Home' },
      { href: '/about/', label: 'About' },
      { href: '/events/', label: 'Events' },
      { href: '/athletes/', label: 'Athletes' },
      { href: '/media/', label: 'Media' },
      { href: '/partnerships/', label: 'Partnerships' },
      { href: '/contact/', label: 'Contact' },
    ],
    join: 'Join TBR',
    menu: 'Menu',
    close: 'Close',
    uae: 'UAE',
    slogan: 'Prove your game. Build your legacy.',
    sound: 'Sound',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    night: 'Night',
    nightLabel: 'Championship night mode',
    liveNow: 'Live now',
    nightBar: 'Night mode · Built for championship nights · Floodlights on',
    follow: 'Follow the bracket',
    sample: 'Sample',
    comingSoon: 'Coming soon',
    titleSuffix: 'TBR — Trial By Rim',
    defaultTitle: 'TBR — Trial By Rim | Competitive 1v1 Basketball',
    description:
      'TBR — Trial By Rim is a basketball organization founded in the UAE to develop, organize and grow competitive 1v1 basketball, from the UAE to the world.',
  },
  ar: {
    dir: 'rtl',
    langName: 'العربية',
    other: 'EN',
    otherLabel: 'English version',
    skip: 'انتقل إلى المحتوى',
    home: 'TBR — Trial By Rim، الصفحة الرئيسية',
    nav: [
      { href: '/', label: 'الرئيسية' },
      { href: '/about/', label: 'من نحن' },
      { href: '/events/', label: 'البطولات' },
      { href: '/athletes/', label: 'اللاعبون' },
      { href: '/media/', label: 'الإعلام' },
      { href: '/partnerships/', label: 'الشراكات' },
      { href: '/contact/', label: 'تواصل' },
    ],
    join: 'انضم إلى TBR',
    menu: 'القائمة',
    close: 'إغلاق',
    uae: 'الإمارات',
    slogan: 'أثبت لعبك. ابنِ إرثك.',
    sound: 'الصوت',
    soundOn: 'الصوت مفعّل',
    soundOff: 'الصوت مغلق',
    night: 'ليلي',
    nightLabel: 'وضع ليلة البطولة',
    liveNow: 'مباشر الآن',
    nightBar: 'الوضع الليلي · مصمم لليالي البطولات · الأضواء مشتعلة',
    follow: 'تابع جدول المواجهات',
    sample: 'نموذج',
    comingSoon: 'قريبًا',
    titleSuffix: 'TBR — Trial By Rim',
    defaultTitle: 'TBR — Trial By Rim | كرة السلة التنافسية واحد ضد واحد',
    description:
      'TBR — Trial By Rim منظمة لكرة السلة تأسست في الإمارات لتطوير وتنظيم وتنمية كرة السلة التنافسية واحد ضد واحد، من الإمارات إلى العالم.',
  },
} as const;

export const t = (lang: Lang) => ui[lang];
