import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ae.tbr.app',
  appName: 'TBR',
  webDir: 'dist',
  backgroundColor: '#050507',
  ios: { contentInset: 'always', backgroundColor: '#050507' },
  android: { backgroundColor: '#050507' },
};

export default config;
