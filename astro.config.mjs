import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set PUBLIC_SITE_URL in .env to your production domain.
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://trialbyrim.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'auto', assets: 'assets' },
  // 'class' lets scoped styles reach the class prop passed to child components.
  scopedStyleStrategy: 'class',
  image: { responsiveStyles: true },
});
