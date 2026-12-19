/**
 * TBR SITE CONFIGURATION
 * ------------------------------------------------------------------
 * Everything here is an editable placeholder. Replace values marked
 * TODO with real details before launch. Environment variables (see
 * .env.example) override the form endpoints and app links at build time.
 */

const env = import.meta.env;

export const site = {
  name: 'TBR — Trial By Rim',
  shortName: 'TBR',
  fullName: 'Trial By Rim',
  slogan: 'Prove your game. Build your legacy.',
  description:
    'TBR — Trial By Rim is a basketball organization founded in the UAE to develop, organize and grow competitive 1v1 basketball, from the UAE to the world.',
  // TODO: set your production domain (also used for sitemap + canonical URLs).
  url: env.PUBLIC_SITE_URL || 'https://trialbyrim.com',
  locale: 'en',
  founded: 'United Arab Emirates',
  // TODO: replace with your real inboxes.
  email: {
    general: 'hello@trialbyrim.com',
    partnerships: 'partners@trialbyrim.com',
    media: 'media@trialbyrim.com',
  },
};

/**
 * TBR APPLICATION LINKS
 * Leave a value empty ('') while the app is not live: buttons then show a
 * "coming soon" state instead of a dead link.
 */
export const app = {
  name: 'TBR App',
  webUrl: env.PUBLIC_APP_URL || '',
  iosUrl: env.PUBLIC_APP_IOS_URL || '',
  androidUrl: env.PUBLIC_APP_ANDROID_URL || '',
  /** Template for athlete profile links. `{id}` is replaced by the athlete's appId. */
  profileUrlTemplate: env.PUBLIC_APP_PROFILE_URL || '',
  get isLive() {
    return Boolean(this.webUrl || this.iosUrl || this.androidUrl);
  },
};

export function appProfileUrl(appId?: string) {
  if (!appId || !app.profileUrlTemplate) return '';
  return app.profileUrlTemplate.replace('{id}', encodeURIComponent(appId));
}

/**
 * FORM ENDPOINTS
 * Any service that accepts a JSON POST works (Formspree, Getform, Basin,
 * your own API route, etc.). While an endpoint is empty the form falls back
 * to opening a pre-filled email to the matching inbox, so nothing is lost.
 */
export const forms = {
  contact: env.PUBLIC_FORM_CONTACT || '',
  partnership: env.PUBLIC_FORM_PARTNERSHIP || '',
  join: env.PUBLIC_FORM_JOIN || '',
  newsletter: env.PUBLIC_FORM_NEWSLETTER || '',
};

/** TODO: replace handles/URLs with the official TBR accounts. */
export const socials = [
  { id: 'instagram', label: 'Instagram', url: 'https://instagram.com/', handle: '@trialbyrim' },
  { id: 'tiktok', label: 'TikTok', url: 'https://tiktok.com/', handle: '@trialbyrim' },
  { id: 'youtube', label: 'YouTube', url: 'https://youtube.com/', handle: 'Trial By Rim' },
  { id: 'x', label: 'X', url: 'https://x.com/', handle: '@trialbyrim' },
  { id: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/', handle: 'Trial By Rim' },
] as const;

/**
 * HERO FILM
 * Drop a muted, looping clip in /public/media and set the paths here.
 * Leave empty to use the animated brand opening instead.
 */
export const heroFilm = {
  mp4: '',
  webm: '',
  poster: '',
};

/**
 * NEXT EVENT COUNTDOWN
 * The homepage clock runs to the next event that has a `date` in its content
 * file. You can also set PUBLIC_NEXT_EVENT_DATE (ISO, e.g. 2027-03-14T20:00:00+04:00).
 * With no date anywhere the clock shows "to be announced" instead of a made-up time.
 */
export const nextEvent = {
  date: env.PUBLIC_NEXT_EVENT_DATE || '',
  slug: 'founding-trials',
};

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/about/', label: 'About' },
  { href: '/events/', label: 'Events' },
  { href: '/athletes/', label: 'Athletes' },
  { href: '/media/', label: 'Media' },
  { href: '/partnerships/', label: 'Partnerships' },
  { href: '/contact/', label: 'Contact' },
];
