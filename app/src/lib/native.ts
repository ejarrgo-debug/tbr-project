import { Capacitor } from '@capacitor/core';

/** Native-app touches. Every call is a no-op in a normal browser. */
export const isNative = Capacitor.isNativePlatform();

export async function initNative() {
  if (!isNative) return;
  const [{ StatusBar, Style }, { SplashScreen }, { App }, { Keyboard }] = await Promise.all([
    import('@capacitor/status-bar'), import('@capacitor/splash-screen'), import('@capacitor/app'), import('@capacitor/keyboard'),
  ]);
  document.documentElement.classList.add('native');
  try { await StatusBar.setStyle({ style: Style.Dark }); if (Capacitor.getPlatform() === 'android') await StatusBar.setBackgroundColor({ color: '#050507' }); } catch { /* not supported */ }
  try { await Keyboard.setAccessoryBarVisible({ isVisible: true }); } catch { /* android */ }
  // Android back button: go back in the app, exit only from the first screen
  App.addListener('backButton', ({ canGoBack }) => { if (canGoBack) history.back(); else void App.exitApp(); });
  document.addEventListener('click', (e) => { if ((e.target as HTMLElement)?.closest('.btn, .tab, .chip, .side-link, .icon-btn, .stat-btn, .card.hover, .list-row')) void tap(); }, { passive: true });
  setTimeout(() => void SplashScreen.hide({ fadeOutDuration: 250 }), 300);
}

export async function tap() {
  if (!isNative) return;
  try { const { Haptics, ImpactStyle } = await import('@capacitor/haptics'); await Haptics.impact({ style: ImpactStyle.Light }); } catch { /* ignore */ }
}
