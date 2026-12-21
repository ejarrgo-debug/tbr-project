import { animate, AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { HTMLMotionProps } from 'motion/react';
import { Crown, RefreshCw, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { create } from 'zustand';
import { sb } from '../lib/supabase';
import { invalidate, useQuery } from '../lib/query';
import { isNative, tap } from '../lib/native';

/* ------------------------------------------------------------------ */
/* Page transitions: push slides in from the side, back slides out,   */
/* switching tabs cross-fades with a little depth. Like a native app. */
/* ------------------------------------------------------------------ */
const depth = (path: string) => path.split('/').filter(Boolean).length;
let lastPath = typeof location !== 'undefined' ? location.pathname : '/';
let lastKind: 'push' | 'pop' | 'swap' = 'swap';

type PM = Pick<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit' | 'transition'>;
export function usePageMotion(): PM {
  const loc = useLocation();
  const type = useNavigationType();
  const reduce = useReducedMotion();
  if (loc.pathname !== lastPath) {
    const from = lastPath;
    lastPath = loc.pathname;
    lastKind = type === 'POP' ? 'pop' : depth(loc.pathname) > depth(from) ? 'push' : depth(loc.pathname) < depth(from) ? 'pop' : 'swap';
  }
  const kind = lastKind;
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  const s = rtl ? -1 : 1;
  if (reduce) return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } };
  const spring = { type: 'spring' as const, stiffness: 420, damping: 40, mass: 0.9 };
  if (kind === 'push') return {
    initial: { opacity: 0, x: 56 * s, scale: 1 },
    animate: { opacity: 1, x: 0, scale: 1, transitionEnd: { transform: 'none' } },
    exit: { opacity: 0, x: -28 * s, scale: 0.985, transition: { duration: 0.16 } },
    transition: spring,
  };
  if (kind === 'pop') return {
    initial: { opacity: 0, x: -40 * s, scale: 0.99 },
    animate: { opacity: 1, x: 0, scale: 1, transitionEnd: { transform: 'none' } },
    exit: { opacity: 0, x: 40 * s, transition: { duration: 0.16 } },
    transition: spring,
  };
  return {
    initial: { opacity: 0, y: 10, scale: 0.985, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', transitionEnd: { transform: 'none', filter: 'none' } },
    exit: { opacity: 0, scale: 0.99, filter: 'blur(4px)', transition: { duration: 0.14 } },
    transition: { duration: 0.42, ease: [0.22, 0.8, 0.12, 1] as const },
  };
}

/* ------------------------------------------------------------------ */
/* Photo flight: tap someone's photo in any list and it flies into    */
/* the big photo on their page.                                       */
/* ------------------------------------------------------------------ */
type Flight = { html: string; rect: DOMRect; at: number } | null;
let flight: Flight = null;

export function FlightLayer() {
  const loc = useLocation();
  const reduce = useReducedMotion();
  const [f, setF] = useState<{ html: string; from: DOMRect; to: DOMRect } | null>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest('a[href]') as HTMLAnchorElement | null;
      if (!a || !/^\/(passport|coaches|academies)\/[^/]+$/.test(a.getAttribute('href') ?? '')) return;
      const av = a.querySelector('.avatar') as HTMLElement | null;
      if (!av) return;
      flight = { html: av.outerHTML, rect: av.getBoundingClientRect(), at: Date.now() };
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  useEffect(() => {
    if (!flight || reduce || Date.now() - flight.at > 1500) { flight = null; return; }
    const fl = flight; flight = null;
    let tries = 0;
    const find = () => {
      const t = document.querySelector('[data-flight-target] .avatar, .avatar[data-flight-target]') as HTMLElement | null;
      if (t && t.getBoundingClientRect().width > 0) {
        const to = t.getBoundingClientRect();
        t.style.opacity = '0';
        setF({ html: fl.html, from: fl.rect, to });
        setTimeout(() => { t.style.opacity = ''; setF(null); }, 620);
      } else if (tries++ < 30) requestAnimationFrame(find);
    };
    requestAnimationFrame(find);
  }, [loc.pathname, reduce]);
  if (!f) return null;
  const sx = f.to.width / f.from.width;
  return (
    <motion.div aria-hidden="true" className="flight" dangerouslySetInnerHTML={{ __html: f.html }}
      style={{ position: 'fixed', left: f.from.left, top: f.from.top, width: f.from.width, height: f.from.height, zIndex: 80, transformOrigin: '0 0', pointerEvents: 'none' }}
      initial={{ x: 0, y: 0, scale: 1 }}
      animate={{ x: f.to.left - f.from.left, y: f.to.top - f.from.top, scale: sx }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }} />
  );
}

/* ------------------------------------------------------------------ */
/* Celebrations: a 1v1 win, a new King of the court                    */
/* ------------------------------------------------------------------ */
type Cele = { kind: 'win' | 'king'; title: string; sub?: string; from?: number; to?: number } | null;
export const useCelebrate = create<{ now: Cele; show: (c: NonNullable<Cele>) => void; hide: () => void }>((set) => ({
  now: null, show: (c) => set({ now: c }), hide: () => set({ now: null }),
}));

function Counter({ from, to }: { from: number; to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const c = animate(from, to, { duration: 1.4, delay: 0.5, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = String(Math.round(v)); } });
    return () => c.stop();
  }, [from, to]);
  return <span ref={ref} className="tnum">{from}</span>;
}

const BITS = Array.from({ length: 34 }, (_, i) => ({ i, a: (i / 34) * Math.PI * 2 + (i % 3) * 0.2, d: 120 + (i * 37) % 160, s: 6 + (i % 4) * 3, c: i % 3 === 0 ? '#e8c46a' : i % 3 === 1 ? 'var(--blade)' : '#fff', r: (i * 47) % 360 }));

export function Celebration() {
  const { now, hide } = useCelebrate();
  const reduce = useReducedMotion();
  useEffect(() => { if (!now) return; void tap(); const t = setTimeout(hide, 4200); return () => clearTimeout(t); }, [now, hide]);
  return (
    <AnimatePresence>
      {now && (
        <motion.div className="celebrate" role="dialog" aria-label={now.title} onClick={hide} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
          {!reduce && BITS.map((b) => (
            <motion.span key={b.i} className="bit" style={{ width: b.s, height: b.s * (b.i % 2 ? 2.4 : 1), background: b.c }}
              initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0 }}
              animate={{ x: Math.cos(b.a) * b.d * 1.6, y: Math.sin(b.a) * b.d * 1.3 + 140, opacity: [1, 1, 0], rotate: b.r * 2, scale: 1 }}
              transition={{ duration: 1.8, delay: 0.25, ease: [0.1, 0.8, 0.3, 1] }} />
          ))}
          <motion.div className="cele-card" initial={{ scale: 0.6, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
            <motion.div className={`cele-icon ${now.kind}`} initial={{ rotate: -30, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 12, delay: 0.15 }}>
              {now.kind === 'king' ? <Crown size={44} aria-hidden="true" /> : <Trophy size={44} aria-hidden="true" />}
            </motion.div>
            <div className="mono kicker" style={{ marginTop: 16 }}>{now.kind === 'king' ? 'New King of the court' : 'Confirmed win'}</div>
            <h2 className="display" style={{ fontSize: 'clamp(2rem, 9vw, 3.4rem)', lineHeight: 0.95, margin: '8px 0' }}>{now.title}</h2>
            {now.sub && <p className="muted">{now.sub}</p>}
            {now.from != null && now.to != null && (
              <div className="cele-rating"><span className="muted mono">RATING</span><span className="display" style={{ fontSize: '3rem' }}><Counter from={now.from} to={now.to} /></span>
                <motion.span className="tag" style={{ color: 'var(--win)' }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}>+{now.to - now.from}</motion.span></div>
            )}
            <p className="muted" style={{ fontSize: '.75rem', marginTop: 14 }}>Tap anywhere to continue</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* Watches my rating and crowns. A confirmed win or a new crown (even while I was away) gets a celebration once. */
async function myStanding(pid: string) {
  const [p, c] = await Promise.all([
    sb().from('players').select('rating_1v1,wins,games').eq('id', pid).maybeSingle(),
    sb().from('courts').select('id,name').eq('king_player_id', pid),
  ]);
  if (p.error || !p.data) return null;
  return { rating: p.data.rating_1v1 as number, wins: p.data.wins as number, kings: ((c.data ?? []) as { id: string; name: string }[]) };
}
export function StandingWatcher({ pid }: { pid?: string }) {
  const q = useQuery(pid ? `standing:${pid}` : null, () => myStanding(pid!), { every: 45000 });
  const show = useCelebrate((s) => s.show);
  useEffect(() => {
    if (!pid || !q.data) return;
    const key = `tbr-standing:${pid}`;
    let prev: { rating: number; wins: number; kings: string[] } | null = null;
    try { prev = JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { /* ignore */ }
    const now = { rating: q.data.rating, wins: q.data.wins, kings: q.data.kings.map((k) => k.id) };
    try { localStorage.setItem(key, JSON.stringify(now)); } catch { /* ignore */ }
    if (!prev) return;
    const newKing = q.data.kings.find((k) => !prev!.kings.includes(k.id));
    if (newKing) show({ kind: 'king', title: newKing.name, sub: 'You hold this court now. Defend it.', from: prev.rating !== now.rating ? prev.rating : undefined, to: prev.rating !== now.rating ? now.rating : undefined });
    else if (now.wins > prev.wins && now.rating > prev.rating) show({ kind: 'win', title: 'You won.', sub: 'Both players confirmed the score.', from: prev.rating, to: now.rating });
  }, [q.data, pid, show]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Pull down at the top of any page to refresh everything              */
/* ------------------------------------------------------------------ */
export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);
  useEffect(() => {
    const coarse = matchMedia('(pointer: coarse)').matches;
    if (!coarse) return;
    const down = (e: TouchEvent) => {
      if (window.scrollY > 0 || (e.target as HTMLElement)?.closest('.sheet, .maplibregl-map, input, textarea, [data-no-pull]')) { start.current = null; return; }
      start.current = e.touches[0].clientY;
    };
    const move = (e: TouchEvent) => { if (start.current == null) return; const d = e.touches[0].clientY - start.current; setPull(d > 0 && window.scrollY <= 0 ? Math.min(d * 0.45, 90) : 0); };
    const up = () => {
      if (start.current == null) return; start.current = null;
      setPull((p) => {
        if (p >= 64) { setBusy(true); void tap(); invalidate(''); setTimeout(() => setBusy(false), 900); }
        return 0;
      });
    };
    addEventListener('touchstart', down, { passive: true });
    addEventListener('touchmove', move, { passive: true });
    addEventListener('touchend', up);
    return () => { removeEventListener('touchstart', down); removeEventListener('touchmove', move); removeEventListener('touchend', up); };
  }, []);
  const shown = busy ? 56 : pull;
  if (!shown) return null;
  return (
    <div className="ptr" aria-hidden={!busy} role={busy ? 'status' : undefined} aria-label={busy ? 'Refreshing' : undefined} style={{ transform: `translate(-50%, ${shown - 44}px)` }}>
      <motion.span animate={busy ? { rotate: 360 } : { rotate: pull * 4 }} transition={busy ? { repeat: Infinity, duration: 0.7, ease: 'linear' } : { duration: 0 }} style={{ display: 'grid', opacity: busy ? 1 : Math.min(pull / 64, 1) }}>
        <RefreshCw size={18} aria-hidden="true" />
      </motion.span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* A soft tap feel on the web too (Android browsers vibrate lightly)   */
/* ------------------------------------------------------------------ */
export function useWebTapFeel() {
  useEffect(() => {
    if (isNative) return; // the phone app uses real haptics instead
    const on = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      if ((e.target as HTMLElement)?.closest('.btn, .tab, .chip, .icon-btn, .stat-btn, .card.hover, .list-row')) { try { navigator.vibrate?.(6); } catch { /* not allowed */ } }
    };
    addEventListener('pointerdown', on, { passive: true });
    return () => removeEventListener('pointerdown', on);
  }, []);
}
