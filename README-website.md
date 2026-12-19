# TBR — Trial By Rim · Official Website

**Prove your game. Build your legacy.**

The official website and brand identity of TBR — Trial By Rim, the organization
building competitive 1v1 basketball, from the UAE to the world.

Built with [Astro](https://astro.build): a static site with almost no JavaScript, so it loads fast, scores well on SEO and can be hosted anywhere (Netlify, Vercel, Cloudflare Pages, S3, any static host).

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # production build in /dist
npm run preview    # serve the production build
npm run brand      # regenerate favicons, avatar and OG image from the logo
```

Requires Node 22+.

## Before launch: what to replace

Everything that needs real information is an editable placeholder. Nothing invented is shown as fact. Sample entries carry a visible **Sample** tag.

| What | Where |
|---|---|
| Domain, emails, social links | `src/config/site.ts` |
| Form endpoints, app links | `.env` (copy `.env.example`) |
| Events | `src/content/events/*.md` |
| Athletes | `src/content/athletes/*.md` |
| News & announcements | `src/content/news/*.md` |
| Videos & media library | `src/data/media.ts` |
| Hero film (optional) | `heroFilm` in `src/config/site.ts` + file in `public/media/` |
| robots.txt sitemap URL | `public/robots.txt` |

Remove `sample: true` from an entry once it is real, or delete the sample files.

### Forms
Contact, partnership enquiry, Join TBR and newsletter forms POST JSON to the
endpoints in `.env` (Formspree, Getform, Basin or your own API all work). They
include validation, a spam honeypot and success and error states. **With no endpoint set,
each form opens a pre-filled email** to the matching inbox, so no message is lost
before the backend is connected.

### The TBR App
The site never recreates app features (accounts, rankings, stats, match histories).
It only links to the app. Set `PUBLIC_APP_URL`, `PUBLIC_APP_IOS_URL`,
`PUBLIC_APP_ANDROID_URL` and `PUBLIC_APP_PROFILE_URL` (with `{id}`). Until then,
app buttons show a "Coming soon" state. Athlete pages link to their app profile via
the `appId` field.

### Adding photography
Every image slot is a `<Frame>` that shows the intended shot ("Portrait · hard side
light · 3:4") until you supply a photo. Put images in `src/assets/` and reference them
from content frontmatter (`cover:`, `photo:`, `gallery:`). Astro optimizes them
automatically into responsive WebP/AVIF.

### Videos
In `src/data/media.ts`, set `youtubeId` (or `mp4`) on an item to make it playable in
the built-in player (privacy-enhanced YouTube embed). Items without a source show
"Coming soon".

---

## Brand identity

Built around the official TBR logo (the crowned rim). See the live **/brand/** page.

- **Logo files**: transparent PNGs extracted from the supplied artwork live in
  `src/assets/` (optimized by Astro) and `public/brand/` (downloads). The hero
  animation uses the logo split into crest, letters and tagline
  (`src/assets/tbr-part-*.png`). **Replace these with master vector/PNG exports when
  you have them** (same file names) and run `npm run brand` to regenerate favicons,
  the social avatar and the OG image.
- **Colour**: Obsidian `#050506` · Chrome gradient `#ECECEF → #8B8D96` · Rim Red
  `#D61F2C` · Red Light `#FF3D47` · Steel `#8E8F99` · Gunmetal `#2A2B31`.
- **Type**: Archivo Expanded Black *Italic* for display (matches the forward lean of
  the blade letters), Archivo for body, JetBrains Mono for data. All self-hosted.

### Motion system
- **Intro**: first visit to the home page per session: logo reveal, red blade
  line, split-curtain exit (`html.intro`, `src/layouts/BaseLayout.astro`).
- **Hero**: the crown drops, the letters slam in, a red blade cuts across with a
  spark burst, then a continuous chrome glint, spotlight beams, rising embers
  and 3D tilt on mouse move (`src/components/HomeHero.astro`, `Sparks.astro`).
- **Site-wide** (`src/scripts/motion.ts`): custom cursor, magnetic buttons,
  3D-tilt cards, scroll progress bar, velocity-skewed marquee, red slash dividers
  that draw on scroll, chrome glint on headlines, scroll-driven "1 / 1" section.
- Everything is progressive enhancement and switches off under
  `prefers-reduced-motion`. Canvas effects pause when off-screen.

## Project structure

```
src/
  config/site.ts        site settings, app links, form endpoints, socials, nav
  lib/brand.ts          palette tokens
  assets/               official logo files (optimized at build)
  content/              events, athletes, news (Markdown)
  data/media.ts         video library + original series
  components/           Header, Footer, Logo, Symbol, Frame, cards, forms…
  layouts/BaseLayout    SEO, Open Graph, JSON-LD, global scripts
  pages/                all routes
  styles/global.css     design tokens + system
scripts/build-brand.ts  generates favicons, avatar and OG image from the logo
```

## Built in
- SEO: per-page titles and descriptions, canonical URLs, Open Graph and Twitter cards,
  sitemap, robots.txt, JSON-LD (SportsOrganization, SportsEvent, NewsArticle).
- Accessibility: semantic landmarks, skip link, keyboard-friendly menu (Esc closes),
  visible focus, labelled form fields with live error messages, `prefers-reduced-motion`
  respected throughout, accessible color contrast.
- Performance: static HTML, self-hosted variable font, no framework runtime, responsive
  image pipeline, CSS-only animations, cross-document view transitions.
