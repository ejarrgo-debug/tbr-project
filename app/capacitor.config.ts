import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The store apps are a native shell that opens the live TBR site.
 * Every change pushed to GitHub goes live to everyone on their next open, with no store re-upload.
 * A new store build is only needed to change the shell itself (icon, name, permissions, native plugins).
 *
 * Change LIVE_URL if the site ever moves to a custom domain, then run `npm run cap:sync` and re-upload once.
 */
const LIVE_URL = 'https://tbrprojecttttapp.vercel.app';

const config: CapacitorConfig = {
  appId: 'ae.tbr.app',
  appName: 'TBR',
  webDir: 'dist',
  backgroundColor: '#050507',
  server: {
    url: LIVE_URL,
    cleartext: false,
    errorPath: 'offline.html', // bundled page shown when there is no internet
    allowNavigation: ['*.supabase.co', 'tiles.openfreemap.org'],
  },
  ios: { contentInset: 'never', backgroundColor: '#050507', limitsNavigationsToAppBoundDomains: false },
  android: { backgroundColor: '#050507', allowMixedContent: false },
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: '#050507', showSpinner: false },
    Keyboard: { resize: 'body' },
  },
};

export default config;
