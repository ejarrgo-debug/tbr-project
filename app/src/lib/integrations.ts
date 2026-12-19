/**
 * Configuration and the services TBR plans to plug in later.
 * Nothing here is faked: if a service isn't connected, the feature that needs it
 * isn't offered (e.g. there is no payment button until payments exist).
 */
export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  // Free map tiles, no key: OpenFreeMap (OpenStreetMap data). Any MapLibre style URL works here.
  mapStyle: (import.meta.env.VITE_MAP_STYLE as string | undefined) || 'https://tiles.openfreemap.org/styles/dark',
};

export const isLive = {
  backend: Boolean(env.supabaseUrl && env.supabaseAnonKey),
};

/*
 * Later, not built yet:
 *  - Payments: sessions and court hours are requests that the coach or academy confirms; players pay on site.
 *    A UAE-licensed gateway (called from a server function, never with a secret key in the browser) comes next.
 *  - AI referee: results are confirmed by both players today. Phone-on-the-fence tracking would add a third,
 *    automatic confirmation.
 *  - Federation: sanctioned events and verification badges are granted by TBR staff (the `federation` role).
 */
