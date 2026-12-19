/**
 * Championship night mode.
 * Turns the whole site into its "event night" look: deeper blacks, red
 * ambient light, rising embers, a live bar, louder crowd. It switches on by
 * itself when an event is marked `status: live` in the content, and anyone
 * can flip it with the floodlight switch in the header (remembered).
 */
import gsap from 'gsap';
import { sound } from './sound';

const KEY = 'tbr-night';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let on = false;
let embersStop: (() => void) | null = null;

function stored(): 'on' | 'off' | null {
  try { return localStorage.getItem(KEY) as 'on' | 'off' | null; } catch { return null; }
}

/** Should night mode be on for this page load? */
export function initialNight() {
  const q = new URLSearchParams(location.search).get('night');
  if (q === '1') return true;
  if (q === '0') return false;
  const s = stored();
  if (s) return s === 'on';
  return root.dataset.live === '1';
}

function syncToggles() {
  document.querySelectorAll<HTMLElement>('[data-night-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(on)));
}

export function setNight(next: boolean, { animate = false, remember = false } = {}) {
  if (remember) { try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch {} }
  const apply = () => {
    on = next;
    root.classList.toggle('night', on);
    syncToggles();
    sound.crowd(on ? 1 : 0.35);
    if (on) startEmbers(); else { embersStop?.(); embersStop = null; }
    document.dispatchEvent(new CustomEvent('tbr:night', { detail: on }));
  };
  if (!animate || reduced) { apply(); return; }
  // Power cut, then the banks clunk on one by one.
  const veil = document.createElement('div');
  veil.className = 'night-veil';
  document.body.appendChild(veil);
  const tl = gsap.timeline({ onComplete: () => veil.remove() });
  tl.to(veil, { opacity: 1, duration: 0.18, ease: 'power2.in' })
    .call(apply)
    .call(() => sound.play('clunk', 0.9, -0.6), [], 0.35)
    .to(veil, { opacity: 0.55, duration: 0.05 }, 0.36)
    .to(veil, { opacity: 0.95, duration: 0.05 }, 0.45)
    .call(() => sound.play('clunk', 0.9, 0.6), [], 0.6)
    .to(veil, { opacity: 0.3, duration: 0.05 }, 0.61)
    .call(() => { if (next) sound.play('cheer', 0.5); else sound.play('clunk', 0.6, 0); }, [], 0.8)
    .to(veil, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.8);
}

export function setupNight() {
  setNight(initialNight());
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-night-toggle]');
    if (b) setNight(!on, { animate: true, remember: true });
  });
  document.addEventListener('astro:after-swap', () => {
    root.classList.toggle('night', on);
    syncToggles();
  });
}

export const isNight = () => on;

/* ------------------------------------------------------------------ */
/* Embers: sparks rising off the court                                  */
/* ------------------------------------------------------------------ */
function startEmbers() {
  if (embersStop || reduced) return;
  const canvas = document.querySelector<HTMLCanvasElement>('.embers');
  if (!canvas) return;
  const g = canvas.getContext('2d')!;
  const dpr = Math.min(devicePixelRatio, 1.5);
  let w = 0, h = 0;
  const resize = () => { w = innerWidth; h = innerHeight; canvas.width = w * dpr; canvas.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  resize();
  addEventListener('resize', resize);

  // pre-rendered glow sprites, one per colour
  const sprite = (c: string) => {
    const s = document.createElement('canvas'); s.width = s.height = 32;
    const x = s.getContext('2d')!; const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fffdf6'); gr.addColorStop(0.25, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return s;
  };
  const sprites = [sprite('#ff3b4b'), sprite('#ff7a3d'), sprite('#ffc27a')];
  type P = { x: number; y: number; vx: number; vy: number; s: number; life: number; max: number; k: number; ph: number };
  const n = Math.min(150, Math.round((w * h) / 11000));
  const make = (fresh = false): P => ({
    x: Math.random() * w, y: fresh ? Math.random() * h : h + 10, vx: (Math.random() - 0.5) * 0.3, vy: -(0.35 + Math.random() * 1.1),
    s: 3 + Math.random() * 9, life: 0, max: 260 + Math.random() * 420, k: (Math.random() * 3) | 0, ph: Math.random() * 6.28,
  });
  const ps: P[] = Array.from({ length: n }, () => make(true));
  const mouse = { x: -999, y: -999 };
  const onMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
  addEventListener('pointermove', onMove, { passive: true });

  canvas.classList.add('is-on');
  const tick = () => {
    if (document.hidden) return;
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const p of ps) {
      p.life++;
      p.ph += 0.03;
      const dx = p.x - mouse.x, dy = p.y - mouse.y; const d2 = dx * dx + dy * dy;
      if (d2 < 14000) { const f = (1 - d2 / 14000) * 0.6; p.vx += (dx / 120) * f; p.vy += (dy / 120) * f * 0.5; }
      p.vx *= 0.985; p.vx += Math.sin(p.ph) * 0.012;
      p.x += p.vx; p.y += p.vy;
      const a = Math.min(1, p.life / 40) * (1 - p.life / p.max);
      if (p.life > p.max || p.y < -20) Object.assign(p, make());
      g.globalAlpha = Math.max(0, a) * (0.55 + 0.45 * Math.sin(p.ph * 3));
      g.drawImage(sprites[p.k], p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    g.globalAlpha = 1;
  };
  gsap.ticker.add(tick);
  embersStop = () => {
    gsap.ticker.remove(tick); removeEventListener('resize', resize); removeEventListener('pointermove', onMove);
    canvas.classList.remove('is-on'); setTimeout(() => g.clearRect(0, 0, w, h), 600);
  };
}
