/**
 * TBR MEDIA LIBRARY
 * Add videos by setting `youtubeId` (preferred) or `mp4` (a file in /public/media).
 * Items without a source show as "Coming soon" and are not clickable.
 * `series` groups content into TBR's original programming formats.
 */
export type MediaType = 'Highlights' | 'Interview' | 'Documentary' | 'Behind the scenes' | 'Rivalry' | 'Photography' | 'Announcement';

export interface MediaItem {
  id: string;
  type: MediaType;
  series?: string;
  title: string;
  summary: string;
  duration?: string;
  youtubeId?: string;
  mp4?: string;
  thumbnail?: string;
  date?: string;
  tone?: 'ultra' | 'night' | 'heat' | 'bone';
  motif?: 'court' | 'rim' | 'duel' | 'crowd';
  featured?: boolean;
  /** Arabic copy for /ar/ pages. */
  ar?: { title?: string; summary?: string; series?: string };
}

const types: Record<string, string> = { Highlights: 'ملخصات', Interview: 'مقابلة', Documentary: 'وثائقي', 'Behind the scenes': 'خلف الكواليس', Rivalry: 'تنافس', Photography: 'تصوير', Announcement: 'إعلان' };
export const typeText = (t: string, lang: 'en' | 'ar' = 'en') => (lang === 'ar' ? types[t] ?? t : t);

/** Original TBR programming formats. */
export const series = [
  { id: 'trials', name: 'Trials', type: 'Highlights', tagline: 'Every official TBR match, cut to the moments that decided it.', ar: { name: 'المواجهات', tagline: 'كل مباراة رسمية في TBR، مختصرة إلى اللحظات التي حسمتها.' } },
  { id: 'one-on-one', name: 'One on One', type: 'Interview', tagline: 'Long-form conversations with the players who step on the court.', ar: { name: 'وجهًا لوجه', tagline: 'حوارات مطوّلة مع اللاعبين الذين يدخلون الملعب.' } },
  { id: 'the-rim', name: 'The Rim', type: 'Documentary', tagline: 'A documentary series following TBR as it builds a sport from the ground up.', ar: { name: 'الحلقة', tagline: 'سلسلة وثائقية ترافق TBR وهي تبني رياضة من الصفر.' } },
  { id: 'before-the-trial', name: 'Before the Trial', type: 'Behind the scenes', tagline: 'Warm-ups, tunnels, nerves. The hour before the first possession.', ar: { name: 'قبل المواجهة', tagline: 'الإحماء، الممرات، التوتر. الساعة التي تسبق الهجمة الأولى.' } },
  { id: 'rivals', name: 'Rivals', type: 'Rivalry', tagline: 'The matchups that keep coming back, and the stories behind them.', ar: { name: 'الخصوم', tagline: 'المواجهات التي تتكرر دائمًا، والقصص التي تقف خلفها.' } },
] as const;

export const media: MediaItem[] = [
  {
    id: 'brand-film',
    type: 'Announcement',
    title: 'Trial By Rim: The Opening Film',
    summary: 'One court. Two players. One winner. The film that introduces TBR to the world.',
    duration: '1:30',
    tone: 'ultra',
    motif: 'duel',
    featured: true,
    ar: { title: 'Trial By Rim: الفيلم الافتتاحي', summary: 'ملعب واحد. لاعبان. فائز واحد. الفيلم الذي يقدّم TBR إلى العالم.' },
  },
  { id: 'trials-01', type: 'Highlights', series: 'Trials', title: 'Founding Trials: Highlights', summary: 'The best possessions from the first official TBR competition.', tone: 'night', motif: 'court', ar: { series: 'المواجهات', title: 'تجارب التأسيس: الملخص', summary: 'أفضل الهجمات من أول منافسة رسمية في TBR.' } },
  { id: 'the-rim-01', type: 'Documentary', series: 'The Rim', title: 'The Rim · Episode 1', summary: 'Why 1v1, why now, and why the UAE.', tone: 'heat', motif: 'rim', ar: { series: 'الحلقة', title: 'الحلقة · الجزء الأول', summary: 'لماذا واحد ضد واحد، ولماذا الآن، ولماذا الإمارات.' } },
  { id: 'one-on-one-01', type: 'Interview', series: 'One on One', title: 'One on One · The Founding Class', summary: 'Meet the first players to carry the TBR name.', tone: 'night', motif: 'duel', ar: { series: 'وجهًا لوجه', title: 'وجهًا لوجه · دفعة التأسيس', summary: 'تعرّف على أول اللاعبين الذين يحملون اسم TBR.' } },
  { id: 'btt-01', type: 'Behind the scenes', series: 'Before the Trial', title: 'Before the Trial · Opening Night', summary: 'Inside the hour before the first official TBR match.', tone: 'night', motif: 'crowd', ar: { series: 'قبل المواجهة', title: 'قبل المواجهة · ليلة الافتتاح', summary: 'من داخل الساعة التي تسبق أول مباراة رسمية في TBR.' } },
  { id: 'rivals-01', type: 'Rivalry', series: 'Rivals', title: 'Rivals · The First Rivalry', summary: 'Every sport needs its first great rivalry. This is where TBR finds it.', tone: 'ultra', motif: 'duel', ar: { series: 'الخصوم', title: 'الخصوم · التنافس الأول', summary: 'كل رياضة تحتاج إلى أول تنافس عظيم. هنا تجده TBR.' } },
];

export const hasSource = (m: MediaItem) => Boolean(m.youtubeId || m.mp4);
