/**
 * INTEGRATION POINTS
 * ------------------
 * The app runs fully on demo data today. Each service below is an interface with
 * a demo implementation. Swap in the real provider by setting the env vars in
 * .env (see .env.example) and filling in the marked function. No partner,
 * provider or federation has been signed or has endorsed TBR: these are slots.
 */

export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  paymentsKey: import.meta.env.VITE_PAYMENTS_PUBLIC_KEY as string | undefined,
  visionEndpoint: import.meta.env.VITE_VISION_ENDPOINT as string | undefined,
  // Free map tiles, no key: OpenFreeMap (OpenStreetMap data). Any MapLibre style URL works here.
  mapStyle: (import.meta.env.VITE_MAP_STYLE as string | undefined) || 'https://tiles.openfreemap.org/styles/dark',
};

export const isLive = {
  backend: Boolean(env.supabaseUrl && env.supabaseAnonKey),
  payments: Boolean(env.paymentsKey),
  vision: Boolean(env.visionEndpoint),
};

/* ---------- 1. Backend (Supabase). Schema: /supabase/schema.sql, demo seed: /supabase/seed.sql ---------- */
// Client + auth live in src/lib/supabase.ts. Courts and runs load from the database when it is
// configured (src/lib/data.ts); players, coaches and academies still come from demo data until
// real records exist.

/* ---------- 1b. Maps: MapLibre GL + OpenFreeMap, free, no key (src/components/CourtMap.tsx) ---------- */
// If the tiles can't load, the stylized SVG map is shown instead.

/* ---------- 2. Payments (coach bookings, court exchange, event entry) ---------- */
export type CheckoutRequest = { amountAed: number; description: string; payee: string; kind: 'coach' | 'court' | 'event' | 'run' };
export type CheckoutResult = { ok: boolean; reference: string; demo: boolean };

export async function checkout(req: CheckoutRequest): Promise<CheckoutResult> {
  // TODO(payments): call a UAE-licensed payment gateway from a server function
  // (never from the browser with a secret key). Hold funds in escrow until the
  // session is marked complete, then pay out the coach / academy.
  await new Promise((r) => setTimeout(r, 900));
  return { ok: true, reference: `DEMO-${req.kind.toUpperCase()}-${Date.now().toString(36)}`, demo: true };
}

/* ---------- 3. AI referee (phone-on-the-fence video tracking) ---------- */
export type VisionEvent = { t: number; kind: 'make' | 'miss' | 'foul' | 'out' | 'check'; player: 0 | 1; points?: number; confidence: number; x: number; y: number };

export interface VisionReferee {
  start(stream: MediaStream | null): void;
  onEvent(cb: (e: VisionEvent) => void): () => void;
  stop(): Promise<{ clipIds: string[] }>;
}

/** Demo referee: simulates a realistic 1v1 to 11 so the flow can be tested end to end. */
export function demoReferee(seedBias = 0.55): VisionReferee {
  let timer: ReturnType<typeof setInterval> | undefined;
  const subs = new Set<(e: VisionEvent) => void>();
  let t = 0;
  return {
    start() {
      // TODO(vision): stream frames to env.visionEndpoint (pose + ball detection
      // model), and emit events from its responses instead of this simulator.
      timer = setInterval(() => {
        t += 1;
        const player = (Math.random() < seedBias ? 0 : 1) as 0 | 1;
        const roll = Math.random();
        const kind: VisionEvent['kind'] = roll < 0.55 ? 'make' : roll < 0.88 ? 'miss' : roll < 0.95 ? 'foul' : 'out';
        const three = kind === 'make' && Math.random() < 0.25;
        const e: VisionEvent = { t, kind, player, points: kind === 'make' ? (three ? 2 : 1) : 0, confidence: 0.86 + Math.random() * 0.13, x: 0.15 + Math.random() * 0.7, y: 0.2 + Math.random() * 0.6 };
        subs.forEach((cb) => cb(e));
      }, 1100);
    },
    onEvent(cb) { subs.add(cb); return () => subs.delete(cb); },
    async stop() { clearInterval(timer); return { clipIds: ['demo-1', 'demo-2', 'demo-3'] }; },
  };
}
