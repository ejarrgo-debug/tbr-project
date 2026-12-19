/**
 * TBR motion engine.
 * One module, loaded once. Persistent pieces (smooth scroll, cursor, blade page
 * transitions) live for the whole visit; everything page-specific is created on
 * `astro:page-load` inside a gsap.context and reverted on `astro:before-swap`.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { initForms } from './forms';
import { initCourt } from './court';
import { sound } from './sound';
import { setupNight, setNight, isNight } from './night';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
const hasWebGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };

/* ------------------------------------------------------------------ */
/* Smooth scroll (persistent)                                          */
/* ------------------------------------------------------------------ */
let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollTo = (target: number | string | HTMLElement, immediate = false) => {
  if (lenis) lenis.scrollTo(target as never, { immediate, offset: 0, duration: 1.4 });
  else if (typeof target === 'number') window.scrollTo(0, target);
  else (typeof target === 'string' ? document.querySelector(target) : target)?.scrollIntoView();
};

/* ------------------------------------------------------------------ */
/* Cursor (persistent element, delegated hover)                         */
/* ------------------------------------------------------------------ */
function setupCursor() {
  if (!finePointer || reduced) return;
  const el = document.querySelector<HTMLElement>('.cursor');
  if (!el) return;
  root.classList.add('has-cursor');
  const ring = el.querySelector<HTMLElement>('.cursor__ring')!;
  const dot = el.querySelector<HTMLElement>('.cursor__dot')!;
  const label = el.querySelector<HTMLElement>('[data-cursor-label]')!;
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const ringPos = { ...pos };
  addEventListener('pointermove', (e) => { pos.x = e.clientX; pos.y = e.clientY; }, { passive: true });
  gsap.ticker.add(() => {
    ringPos.x += (pos.x - ringPos.x) * 0.18;
    ringPos.y += (pos.y - ringPos.y) * 0.18;
    dot.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
    ring.style.transform = `translate3d(${ringPos.x}px,${ringPos.y}px,0)`;
    label.style.transform = `translate3d(${ringPos.x}px,${ringPos.y}px,0) translate(-50%,-50%)`;
  });
  document.addEventListener('pointerover', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor], a, button, [data-video], label, select, input, textarea');
    el.classList.toggle('is-hover', !!t);
    const text = t?.dataset.cursor;
    el.classList.toggle('is-label', !!text && text !== 'Home');
    if (text) label.textContent = text;
  });
  document.addEventListener('pointerleave', () => el.classList.remove('is-hover', 'is-label'));
}

/* ------------------------------------------------------------------ */
/* Blade page transition (persistent curtain)                           */
/* ------------------------------------------------------------------ */
function setupTransitions() {
  const curtain = () => document.querySelector<HTMLElement>('.curtain');
  document.addEventListener('astro:before-preparation', (ev: any) => {
    const c = curtain();
    if (!c || reduced) return;
    const original = ev.loader;
    ev.loader = async () => {
      const panel = c.querySelector('.curtain__panel');
      const edge = c.querySelector('.curtain__edge');
      const mark = c.querySelector('.curtain__mark');
      gsap.set(panel, { xPercent: 0, x: '-195vw' });
      gsap.set(edge, { x: '-30vw' });
      const tl = gsap.timeline();
      sound.play('whoosh', 0.8);
      tl.to(edge, { x: '130vw', duration: 0.7, ease: 'expo.inOut' }, 0)
        .to(panel, { x: '0vw', duration: 0.7, ease: 'expo.inOut' }, 0.04)
        .fromTo(mark, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }, 0.45);
      await Promise.all([tl.then(), original()]);
    };
  });
  document.addEventListener('astro:after-swap', () => {
    root.classList.add('js');
    const wm = location.pathname.match(/^(?:\/ar)?\/athletes\/([^/]+)\/$/);
    let seen = true; try { seen = !!wm && !!sessionStorage.getItem('tbr-walkout-' + wm[1]); } catch {}
    root.classList.toggle('walkout-on', !!wm && !seen && !reduced);
    if (finePointer && !reduced) root.classList.add('has-cursor');
    lenis?.scrollTo(0, { immediate: true, force: true });
    const c = curtain();
    if (!c || reduced) return;
    const panel = c.querySelector('.curtain__panel');
    const mark = c.querySelector('.curtain__mark');
    gsap.timeline()
      .to(mark, { opacity: 0, duration: 0.2 })
      .to(panel, { x: '195vw', duration: 0.8, ease: 'expo.inOut' }, 0.05);
  });
}

/* ------------------------------------------------------------------ */
/* Sound (persistent): toggle, and the small sounds of the interface    */
/* ------------------------------------------------------------------ */
function setupSound() {
  const sync = (on: boolean) => document.querySelectorAll<HTMLElement>('[data-sound-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(on));
  });
  sync(sound.enabled);
  sound.onChange(sync);
  sound.armResume();
  document.addEventListener('astro:after-swap', () => sync(sound.enabled));
  document.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-sound-toggle]')) sound.toggle();
  });
  const panOf = (x: number) => (x / innerWidth) * 2 - 1;
  document.addEventListener('pointerdown', (e) => {
    const t = (e.target as HTMLElement).closest('a, button, [role="button"], label');
    if (t && !t.closest('[data-sound-toggle], [data-game]')) sound.play('tap', 1, panOf(e.clientX));
  });
  let last = 0;
  document.addEventListener('pointerover', (e) => {
    const t = (e.target as HTMLElement).closest('.hdr__nav a, [data-menu-link], .btn, [data-filter]');
    const now = performance.now();
    if (t && now - last > 70) { last = now; sound.play('tick', 1, panOf(e.clientX)); }
  });
}

/* ------------------------------------------------------------------ */
/* Per-page modules                                                     */
/* ------------------------------------------------------------------ */
type Cleanup = () => void;
let ctx: gsap.Context | null = null;
let cleanups: Cleanup[] = [];
const onCleanup = (fn: Cleanup) => cleanups.push(fn);

function header() {
  const hdr = document.querySelector<HTMLElement>('[data-header]');
  const btn = document.querySelector<HTMLButtonElement>('[data-menu-btn]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  if (!hdr || !btn || !menu) return;
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    hdr.classList.toggle('is-scrolled', y > 30);
    if (menu.hidden) hdr.classList.toggle('is-hidden', y > 500 && y > lastY + 2);
    if (y < lastY - 2) hdr.classList.remove('is-hidden');
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onCleanup(() => removeEventListener('scroll', onScroll));
  onScroll();

  const txt = btn.querySelector<HTMLElement>('[data-menu-txt]');
  const setOpen = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    if (txt) txt.textContent = (open ? btn.dataset.labelClose : btn.dataset.labelOpen) || (open ? 'Close' : 'Menu');
    if (open) {
      menu.hidden = false; menu.classList.remove('is-closing'); menu.classList.add('is-opening');
      lenis?.stop(); root.style.overflow = 'hidden';
      menu.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
    } else {
      menu.classList.remove('is-opening'); menu.classList.add('is-closing');
      lenis?.start(); root.style.overflow = '';
      setTimeout(() => { menu.hidden = true; menu.classList.remove('is-closing'); }, reduced ? 0 : 480);
    }
  };
  btn.addEventListener('click', () => setOpen(menu.hidden));
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); } };
  document.addEventListener('keydown', onKey);
  onCleanup(() => { document.removeEventListener('keydown', onKey); lenis?.start(); root.style.overflow = ''; });

  // The blade follows the hovered menu item
  const blade = menu.querySelector<HTMLElement>('.menu__blade');
  menu.querySelectorAll<HTMLElement>('[data-menu-link]').forEach((a) => {
    a.addEventListener('pointerenter', () => {
      if (!blade) return;
      const r = a.getBoundingClientRect();
      blade.style.setProperty('--by', `${r.top + r.height / 2 + menu.scrollTop}px`);
      blade.style.setProperty('--bs', '1');
    });
  });
  menu.querySelector('[data-menu-list]')?.addEventListener('pointerleave', () => blade?.style.setProperty('--bs', '0'));

  // UAE clock (Gulf Standard Time)
  const clock = hdr.querySelector<HTMLElement>('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Dubai' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick();
    const id = setInterval(tick, 1000);
    onCleanup(() => clearInterval(id));
  }
}

function videoModal() {
  const modal = document.querySelector<HTMLDialogElement>('[data-video-modal]');
  if (!modal) return;
  const stage = modal.querySelector<HTMLElement>('[data-video-stage]')!;
  const title = modal.querySelector<HTMLElement>('[data-video-title]')!;
  let opener: HTMLElement | null = null;
  modal.addEventListener('close', () => { stage.innerHTML = ''; lenis?.start(); opener?.focus(); });
  modal.querySelector('[data-video-close]')!.addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  document.querySelectorAll<HTMLElement>('[data-video]').forEach((el) => {
    el.addEventListener('click', () => {
      const { youtube, mp4, title: t } = el.dataset;
      if (!youtube && !mp4) return;
      opener = el;
      title.textContent = t ?? '';
      if (youtube) {
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtube)}?autoplay=1&rel=0&modestbranding=1`;
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.title = t ?? 'Video';
        stage.replaceChildren(f);
      } else if (mp4) {
        const v = document.createElement('video');
        v.src = mp4; v.controls = true; v.autoplay = true; v.playsInline = true;
        stage.replaceChildren(v);
      }
      lenis?.stop();
      modal.showModal();
    });
  });
}

function reveals() {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (reduced || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  els.forEach((el) => io.observe(el));
  onCleanup(() => io.disconnect());
}

/** Headlines: lines rise out of masks, skewed like a blade cut. */
function splitHeadlines() {
  document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
    const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
      onSplit(self) {
        return gsap.from(self.lines, {
          yPercent: 115, skewY: 6, rotate: 1.5, transformOrigin: '0 100%', duration: 1.1, stagger: 0.09, ease: 'expo.out',
          scrollTrigger: el.dataset.split === 'now' ? undefined : { trigger: el, start: 'top 88%', once: true },
          delay: el.dataset.split === 'now' ? Number(el.dataset.delay || 0.15) : 0,
        });
      },
    });
    onCleanup(() => split.revert());
  });
}

/** Kinetic width: headlines stretch from condensed to extended as they cross the screen. */
function stretch() {
  document.querySelectorAll<HTMLElement>('[data-stretch]').forEach((el) => {
    const [from, to] = (el.dataset.stretch || '60,140').split(',').map(Number);
    gsap.fromTo(el, { fontStretch: `${from}%` }, {
      fontStretch: `${to}%`, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 95%', end: 'bottom 35%', scrub: 0.6 },
    });
  });
}

function parallax() {
  document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
    const amt = Number(el.dataset.parallax || 0.15);
    gsap.fromTo(el, { yPercent: -amt * 100 }, {
      yPercent: amt * 100, ease: 'none',
      scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

/** Marquees whose speed and skew react to scroll velocity. */
function marquees() {
  document.querySelectorAll<HTMLElement>('[data-marquee]').forEach((el) => {
    const track = el.querySelector<HTMLElement>('[data-marquee-track]');
    if (!track) return;
    const dir = Number(el.dataset.marquee || 1);
    const base = Number(el.dataset.speed || 60); // px per second
    let x = 0; let boost = 0; let w = track.scrollWidth / 2;
    const ro = new ResizeObserver(() => { w = track.scrollWidth / 2; });
    ro.observe(track);
    const tick = (_t: number, dt: number) => {
      const v = lenis ? lenis.velocity : 0;
      boost += (Math.abs(v) * 2.2 - boost) * 0.08;
      x -= ((base + boost * 18) * dt) / 1000 * dir * (v < 0 ? -1 : 1);
      if (x <= -w) x += w; if (x > 0) x -= w;
      track.style.transform = `translate3d(${x}px,0,0) skewX(${gsap.utils.clamp(-12, 12, -v * 0.6)}deg)`;
    };
    gsap.ticker.add(tick);
    onCleanup(() => { gsap.ticker.remove(tick); ro.disconnect(); });
  });
}

function magnetic() {
  if (!finePointer || reduced) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.35);
      yTo((e.clientY - r.top - r.height / 2) * 0.45);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/** Pointer-following spotlights and chrome sheens. */
function spotlights() {
  document.querySelectorAll<HTMLElement>('[data-spotlight], [data-sheen="pointer"]').forEach((el) => {
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      el.style.setProperty('--mx', `${px}%`);
      el.style.setProperty('--my', `${py}%`);
      el.style.setProperty('--sx', `${px * 1.6 - 30}%`);
      el.style.setProperty('--sy', `${py}%`);
    };
    const target = el.dataset.sheen === 'pointer' ? window : el;
    target.addEventListener('pointermove', onMove as EventListener, { passive: true });
    onCleanup(() => target.removeEventListener('pointermove', onMove as EventListener));
  });
}

function tilt() {
  if (!finePointer || reduced) return;
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    gsap.set(el, { transformPerspective: 900 });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ---------- Home: hero blade split ---------- */
function heroBlade() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const a = hero.querySelector<HTMLElement>('[data-layer-a]');
  const blade = hero.querySelector<HTMLElement>('[data-blade]');
  const labelA = hero.querySelector<HTMLElement>('[data-side-a]');
  const labelB = hero.querySelector<HTMLElement>('[data-side-b]');
  if (!a || !blade) return;
  const TAN = Math.tan((17 * Math.PI) / 180);
  let target = 0.56; let cur = reduced ? 0.56 : -0.2; let active = true; let t0 = performance.now(); let lastMove = 0;
  const onMove = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    target = gsap.utils.clamp(0.12, 0.9, (e.clientX - r.left) / r.width);
    lastMove = performance.now();
  };
  hero.addEventListener('pointermove', onMove, { passive: true });
  const io = new IntersectionObserver(([e]) => { active = e.isIntersecting; });
  io.observe(hero);
  const draw = () => {
    if (!active) return;
    const now = performance.now();
    // Idle (and on touch): the blade sways on its own, like two players feeling each other out.
    if (now - lastMove > 2500) target = 0.56 + Math.sin((now - t0) / 1600) * 0.16;
    cur += (target - cur) * (reduced ? 1 : 0.07);
    const hr = hero.getBoundingClientRect(); const lr = a.getBoundingClientRect();
    const w = hr.width; const h = hr.height;
    const x = cur * w;
    // the blade passes through (x, h/2) of the hero at 17°; express it in the layer's own box
    const ty = lr.top - hr.top; const lx = lr.left - hr.left;
    const xt = x + (h / 2 - ty) * TAN - lx;
    const xb = x + (h / 2 - (ty + lr.height)) * TAN - lx;
    a.style.clipPath = `polygon(-20px -20px, ${xt}px -20px, ${xb}px ${lr.height + 20}px, -20px ${lr.height + 20}px)`;
    blade.style.transform = `translate3d(${x}px,0,0) rotate(17deg)`;
    const share = Math.round(gsap.utils.clamp(0, 1, cur) * 100);
    if (labelA) labelA.textContent = String(share).padStart(2, '0');
    if (labelB) labelB.textContent = String(100 - share).padStart(2, '0');
  };
  gsap.ticker.add(draw);
  onCleanup(() => { gsap.ticker.remove(draw); io.disconnect(); hero.removeEventListener('pointermove', onMove); });

  // Hero leaves: content drifts and the court tilts away
  gsap.to(hero.querySelector('[data-hero-inner]'), { yPercent: 18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  const logoEl = hero.querySelector<HTMLElement>('[data-hero-logo]');
  const logoTween = gsap.to(logoEl, { yPercent: -10, scale: 1.12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

  // The 3D chrome logo replaces the flat artwork when WebGL is available.
  const gl = hero.querySelector<HTMLCanvasElement>('[data-logo3d]');
  if (gl && logoEl && !reduced && hasWebGL()) {
    let alive = true; let api: { setProgress(p: number): void; destroy(): void } | null = null;
    onCleanup(() => { alive = false; api?.destroy(); });
    import('./logo3d').then(({ initLogo3D }) => {
      if (!alive) return;
      logoTween.scrollTrigger?.kill(); logoTween.kill(); gsap.set(logoEl, { clearProps: 'transform' });
      api = initLogo3D(gl, { anchor: logoEl, reduced });
      if (!api) return;
      hero.classList.add('has-3d');
      let burst = false;
      ScrollTrigger.create({
        trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
        onUpdate(self) {
          api!.setProgress(Math.min(1, self.progress * 1.25));
          if (self.progress > 0.08 && !burst) { burst = true; sound.play('boom', 0.35); sound.play('swish', 0.5); }
          if (self.progress < 0.03) burst = false;
        },
      });
    }).catch(() => {});
  }

  const court = hero.querySelector<HTMLCanvasElement>('[data-court]');
  if (court) onCleanup(initCourt(court, { reduced }));
}

/* ---------- Home: the opening sequence ---------- */
function intro(): Promise<void> {
  const scene = document.querySelector<HTMLElement>('[data-intro]');
  if (!scene || !root.classList.contains('intro')) return Promise.resolve();
  try { sessionStorage.setItem('tbr-intro', '1'); } catch {}
  lenis?.stop();
  const lights = scene.querySelectorAll('.intro-scene__lights i');
  const count = scene.querySelector<HTMLElement>('[data-intro-count]');
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  // floodlights clunk on, one bank at a time, with a flicker
  lights.forEach((l, i) => {
    tl.call(() => { l.classList.add('on'); sound.play('clunk', 0.7, (i / (lights.length - 1)) * 1.6 - 0.8); }, [], 0.18 + i * 0.16)
      .call(() => l.classList.remove('on'), [], 0.22 + i * 0.16)
      .call(() => l.classList.add('on'), [], 0.27 + i * 0.16);
  });
  tl.to(count, { textContent: 100, snap: { textContent: 1 }, duration: 2.2, ease: 'power2.inOut', onUpdate() { if (count) count.textContent = String(Math.round(Number(count.textContent))).padStart(2, '0'); } }, 0)
    .to('.intro-scene__cone', { opacity: 1, duration: 0.6 }, 0.75)
    .fromTo('.intro-scene__crest', { opacity: 0, yPercent: -60, filter: 'blur(12px) brightness(3)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px) brightness(1)', duration: 1, ease: 'back.out(1.6)' }, 0.85)
    .fromTo('.intro-scene__letters', { opacity: 0, xPercent: -40, skewX: -25, filter: 'blur(14px) brightness(2.5)' }, { opacity: 1, xPercent: 0, skewX: 0, filter: 'blur(0px) brightness(1)', duration: 0.7, ease: 'power4.out' }, 1.2)
    .to('.intro-scene__slash', { scaleY: 1, duration: 0.5, ease: 'power4.inOut' }, 1.55)
    .fromTo('.intro-scene__tag', { opacity: 0, scaleX: 0.6 }, { opacity: 1, scaleX: 1, duration: 0.8 }, 1.6)
    .to('.intro-scene__slash', { opacity: 0, duration: 0.3 }, 2.3)
    .to(['.intro-scene__logo', '.intro-scene__lights', '.intro-scene__cone', '.intro-scene__count'], { opacity: 0, scale: 1.04, duration: 0.5, ease: 'power2.in' }, 2.35)
    .to('.intro-scene__half--a', { xPercent: -100, yPercent: 8, duration: 1.1, ease: 'expo.inOut' }, 2.55)
    .to('.intro-scene__half--b', { xPercent: 100, yPercent: -8, duration: 1.1, ease: 'expo.inOut' }, 2.55);
  const skip = () => tl.progress(1);
  scene.addEventListener('click', skip);
  addEventListener('keydown', skip, { once: true });
  return new Promise((resolve) => {
    tl.call(() => { root.classList.remove('intro'); lenis?.start(); resolve(); }, [], 3.5);
    // hero copy starts as the scene splits
    tl.call(() => document.dispatchEvent(new CustomEvent('tbr:intro-split')), [], 2.7);
  });
}

function heroEntrance(delayed: boolean) {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const phero = document.querySelector<HTMLElement>('.phero');
  if (reduced) return;
  if (!hero && phero) {
    gsap.from(phero.querySelectorAll('[data-hero-line]'), { yPercent: 110, skewY: 8, duration: 1.2, stagger: 0.1, ease: 'expo.out', delay: 0.35 });
    return;
  }
  if (!hero) return;
  const lines = hero.querySelectorAll('[data-hero-line]');
  const tl = gsap.timeline({ paused: delayed, delay: delayed ? 0 : 0.2 });
  tl.from(lines, { yPercent: 110, skewY: 8, duration: 1.2, stagger: 0.1, ease: 'expo.out' })
    .from(hero.querySelectorAll('[data-hero-fade]'), { opacity: 0, y: 20, duration: 1, stagger: 0.08, ease: 'power3.out' }, 0.5)
    .from(hero.querySelector('[data-hero-logo]'), { opacity: 0, scale: 0.92, filter: 'blur(10px)', duration: 1.6, ease: 'expo.out' }, 0.1)
    .from(hero.querySelector('[data-blade]'), { opacity: 0, duration: 0.6 }, 0.3);
  if (delayed) {
    const go = () => tl.play();
    document.addEventListener('tbr:intro-split', go, { once: true });
    onCleanup(() => document.removeEventListener('tbr:intro-split', go));
  }
}

/* ---------- Home: the rim manifesto (pinned) ---------- */
function ring() {
  document.querySelectorAll<HTMLElement>('[data-ring]').forEach((sec) => {
    const circle = sec.querySelector<SVGCircleElement>('[data-ring-stroke]');
    const orbit = sec.querySelector<SVGGElement>('[data-ring-orbit]');
    const words = sec.querySelector<HTMLElement>('[data-ring-words]');
    const split = words ? SplitText.create(words, { type: 'words' }) : null;
    onCleanup(() => split?.revert());
    if (reduced) return;
    const mm = gsap.matchMedia();
    mm.add({ desktop: '(min-width: 800px)', mobile: '(max-width: 799px)' }, (c) => {
      const len = circle ? circle.getTotalLength() : 0;
      if (circle) gsap.set(circle, { strokeDasharray: len, strokeDashoffset: len });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: sec, start: 'top top', end: c.conditions?.desktop ? '+=180%' : '+=120%', scrub: 0.8, pin: true },
      });
      if (circle) tl.to(circle, { strokeDashoffset: 0, ease: 'none' }, 0);
      if (orbit) tl.to(orbit, { rotation: 200, svgOrigin: '500 500', ease: 'none' }, 0);
      if (split) tl.fromTo(split.words, { opacity: 0.12 }, { opacity: 1, stagger: 0.05, ease: 'none' }, 0);
      tl.fromTo(sec.querySelector('[data-ring-ball]'), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, ease: 'none' }, 0.6);
    });
    onCleanup(() => mm.revert());
  });
}

/* ---------- The Docket: horizontal case files ---------- */
function hscroll() {
  document.querySelectorAll<HTMLElement>('[data-hscroll]').forEach((sec) => {
    const track = sec.querySelector<HTMLElement>('[data-hscroll-track]');
    if (!track || reduced) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const dist = () => track.scrollWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${dist()}`, scrub: 0.7, pin: true, invalidateOnRefresh: true },
      });
      // stamps slam onto each file as it reaches the centre
      track.querySelectorAll<HTMLElement>('[data-stamp]').forEach((st) => {
        gsap.fromTo(st, { scale: 2.6, opacity: 0, rotate: -24 }, {
          scale: 1, opacity: 1, rotate: -9, ease: 'back.out(2.2)', duration: 0.45, onStart: () => sound.play('stamp', 0.8),
          scrollTrigger: { trigger: st.closest('[data-file]') || st, containerAnimation: tween, start: 'left 70%', toggleActions: 'play none none reverse' },
        });
      });
      const bar = sec.querySelector<HTMLElement>('[data-hscroll-bar]');
      if (bar) gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${dist()}`, scrub: true } });
    });
    onCleanup(() => mm.revert());
  });
}

/* ---------- Closing: the floodlights come on ---------- */
function floodlights() {
  document.querySelectorAll<HTMLElement>('[data-lights]').forEach((sec) => {
    const banks = sec.querySelectorAll<HTMLElement>('[data-bank]');
    if (reduced) { banks.forEach((b) => b.classList.add('on')); sec.style.setProperty('--lit', '1'); return; }
    ScrollTrigger.create({
      trigger: sec, start: 'top 75%', end: 'center 55%', scrub: true,
      onUpdate(self) {
        sec.style.setProperty('--lit', self.progress.toFixed(3));
        banks.forEach((b, i) => {
          const lit = self.progress > (i + 1) / (banks.length + 1);
          if (lit && !b.classList.contains('on')) sound.play('clunk', 0.6, (i / Math.max(1, banks.length - 1)) * 1.6 - 0.8);
          b.classList.toggle('on', lit);
        });
      },
    });
  });
}

function footerGiant() {
  const g = document.querySelector<HTMLElement>('[data-footer-giant]');
  if (!g || reduced) return;
  gsap.fromTo(g, { yPercent: 40, scaleY: 0.6, opacity: 0.2 }, { yPercent: 0, scaleY: 1, opacity: 0.9, ease: 'none', scrollTrigger: { trigger: g, start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

function counters() {
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    if (reduced) { el.textContent = String(end); return; }
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => { el.textContent = String(Math.round(o.v)).padStart(el.dataset.pad ? Number(el.dataset.pad) : 1, '0'); } });
  });
}

/** Elements that draw themselves (SVG paths with data-draw). */
function draws() {
  document.querySelectorAll<SVGGeometryElement>('[data-draw]').forEach((p) => {
    const len = p.getTotalLength();
    if (reduced) return;
    gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 2, ease: 'power2.inOut', scrollTrigger: { trigger: p.closest('section') || p, start: 'top 70%', once: true } });
  });
}

function anchors() {
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href')!;
    if (id === '#top' || a.hasAttribute('data-scroll-top')) { e.preventDefault(); scrollTo(0); return; }
    const t = document.querySelector<HTMLElement>(id);
    if (t) { e.preventDefault(); scrollTo(t); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  };
  document.addEventListener('click', onClick);
  onCleanup(() => document.removeEventListener('click', onClick));
}

/** Filters (events, media): show/hide items by data-cat. */
function filters() {
  document.querySelectorAll<HTMLElement>('[data-filter-group]').forEach((group) => {
    const target = document.querySelector<HTMLElement>(group.dataset.filterGroup!);
    if (!target) return;
    group.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        const f = btn.dataset.filter;
        const items = target.querySelectorAll<HTMLElement>('[data-cat]');
        items.forEach((it) => { it.hidden = !(f === 'all' || it.dataset.cat?.split(' ').includes(f!)); });
        if (!reduced) gsap.fromTo([...items].filter((i) => !i.hidden), { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.6, ease: 'power3.out' });
        ScrollTrigger.refresh();
      });
    });
  });
}

/** Countdown clocks: flip on change; shuffle while the date is TBA; zero flips night mode on. */
function countdowns() {
  document.querySelectorAll<HTMLElement>('[data-countdown]').forEach((el) => {
    const cells = { d: el.querySelector<HTMLElement>('[data-cd="d"]'), h: el.querySelector<HTMLElement>('[data-cd="h"]'), m: el.querySelector<HTMLElement>('[data-cd="m"]'), s: el.querySelector<HTMLElement>('[data-cd="s"]') };
    const target = el.dataset.target ? Date.parse(el.dataset.target) : NaN;
    const set = (k: keyof typeof cells, v: string) => {
      const c = cells[k]; if (!c || c.textContent === v) return;
      c.textContent = v;
      if (!reduced) gsap.fromTo(c, { yPercent: -45, opacity: 0, filter: 'blur(4px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' });
    };
    let inView = false;
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; });
    io.observe(el);
    let wasPositive = Number.isFinite(target) && target > Date.now();
    const tick = () => {
      if (Number.isFinite(target)) {
        const ms = Math.max(0, target - Date.now());
        const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60;
        set('d', String(d).padStart(2, '0')); set('h', String(h).padStart(2, '0')); set('m', String(m).padStart(2, '0')); set('s', String(sec).padStart(2, '0'));
        if (wasPositive && ms === 0) { wasPositive = false; if (!isNight()) setNight(true, { animate: true }); sound.play('horn', 1); }
      } else if (inView && !reduced) {
        // date TBA: the digits keep shuffling, like a board waiting for the draw
        (Object.keys(cells) as (keyof typeof cells)[]).forEach((k) => { const c = cells[k]; if (c) c.textContent = Math.random() > 0.35 ? String(Math.floor(Math.random() * 100)).padStart(2, '0') : '--'; });
      }
    };
    tick();
    const id = setInterval(tick, Number.isFinite(target) ? 1000 : 140);
    onCleanup(() => { clearInterval(id); io.disconnect(); });
  });
}

/** Brackets: draw elbow connectors between rounds, animate them in, mark a live match in night mode. */
function brackets() {
  document.querySelectorAll<HTMLElement>('[data-bracket]').forEach((bk) => {
    const grid = bk.querySelector<HTMLElement>('[data-bracket-grid]');
    const svg = bk.querySelector<SVGSVGElement>('[data-bracket-lines]');
    if (!grid || !svg) return;
    const rtl = getComputedStyle(grid).direction === 'rtl';
    const draw = () => {
      const g = grid.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`);
      const paths: string[] = [];
      grid.querySelectorAll<HTMLElement>('.bk__match').forEach((m) => {
        const r = Number(m.dataset.r), i = Number(m.dataset.m);
        const next = grid.querySelector<HTMLElement>(`.bk__match[data-r="${r + 1}"][data-m="${Math.floor(i / 2)}"]`);
        if (!next) return;
        const a = m.getBoundingClientRect(), b = next.getBoundingClientRect();
        const x1 = (rtl ? a.left : a.right) - g.left, y1 = a.top + a.height / 2 - g.top;
        const x2 = (rtl ? b.right : b.left) - g.left, y2 = b.top + b.height / 2 - g.top;
        const mx = (x1 + x2) / 2;
        paths.push(`<path d="M${x1} ${y1} H${mx} V${y2} H${x2}" />`);
      });
      svg.innerHTML = paths.join('');
      return svg.querySelectorAll('path');
    };
    let ps = draw();
    const ro = new ResizeObserver(() => { ps = draw(); });
    ro.observe(grid);
    onCleanup(() => ro.disconnect());
    if (!reduced) {
      ScrollTrigger.create({ trigger: bk, start: 'top 75%', once: true, onEnter: () => {
        ps = draw();
        ps.forEach((p) => { const len = (p as SVGPathElement).getTotalLength(); gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', delay: 0.2 + Math.random() * 0.6 }); });
        gsap.from(grid.querySelectorAll('.bk__match'), { opacity: 0, x: rtl ? 30 : -30, duration: 0.6, stagger: 0.025, ease: 'power3.out' });
      } });
    }
    // night mode: one opening-round match is "on court"
    const first = grid.querySelector('.bk__match[data-r="0"]');
    const mark = () => first?.classList.toggle('is-live', root.classList.contains('night'));
    mark();
    document.addEventListener('tbr:night', mark);
    onCleanup(() => document.removeEventListener('tbr:night', mark));
  });
}

/** Athlete walkouts. */
function walkouts() {
  const el = document.querySelector<HTMLElement>('[data-walkout]');
  if (!el || reduced) { root.classList.remove('walkout-on'); return; }
  let alive = true; let stop: (() => void) | null = null;
  const mod = import('./walkout');
  mod.then(({ runWalkout }) => { if (alive) stop = runWalkout(el, { lenis }); else root.classList.remove('walkout-on'); })
    .catch(() => root.classList.remove('walkout-on'));
  const replay = (ev: Event) => {
    if (!(ev.target as Element).closest('[data-walkout-replay]')) return;
    stop?.();
    mod.then(({ runWalkout }) => { if (alive) { scrollTo(0, 0); stop = runWalkout(el, { lenis, force: true }); } });
  };
  document.addEventListener('click', replay);
  onCleanup(() => { alive = false; stop?.(); root.classList.remove('walkout-on'); document.removeEventListener('click', replay); });
}

/** The playable 1v1: loaded when it comes near the screen. */
function games() {
  document.querySelectorAll<HTMLElement>('[data-game]').forEach((el) => {
    let alive = true; let stop: (() => void) | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('./game').then(({ initGame }) => { if (alive) stop = initGame(el, { reduced }); });
    }, { rootMargin: '600px 0px' });
    io.observe(el);
    onCleanup(() => { alive = false; io.disconnect(); stop?.(); });
  });
}

/** Small page widgets: the brand type tester, join-role preselect. */
function widgets() {
  const range = document.querySelector<HTMLInputElement>('[data-spec-range]');
  const sample = document.querySelector<HTMLElement>('[data-spec-sample]');
  const out = document.querySelector<HTMLOutputElement>('[data-spec-out]');
  if (range && sample) {
    const set = () => { sample.style.setProperty('--w', `${range.value}%`); if (out) out.textContent = `${range.value}%`; };
    range.addEventListener('input', set); set();
  }
  document.querySelectorAll<HTMLAnchorElement>('[data-role]').forEach((a) => {
    a.addEventListener('click', () => {
      const radio = document.querySelector<HTMLInputElement>(`input[name="role"][value="${a.dataset.role}"]`);
      if (radio) radio.checked = true;
    });
  });
}

/* ------------------------------------------------------------------ */
/* Lifecycle                                                            */
/* ------------------------------------------------------------------ */
async function init() {
  cleanups = [];
  initForms();
  header();
  videoModal();
  reveals();
  anchors();
  filters();
  widgets();
  countdowns();
  games();
  walkouts();
  const introRunning = root.classList.contains('intro') && !!document.querySelector('[data-intro]');
  ctx = gsap.context(() => {
    splitHeadlines();
    stretch();
    parallax();
    marquees();
    magnetic();
    spotlights();
    tilt();
    heroBlade();
    heroEntrance(introRunning);
    ring();
    hscroll();
    floodlights();
    footerGiant();
    counters();
    draws();
    brackets();
  });
  if (introRunning) intro();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

function destroy() {
  cleanups.forEach((fn) => { try { fn(); } catch {} });
  cleanups = [];
  ctx?.revert();
  ctx = null;
  ScrollTrigger.getAll().forEach((t) => t.kill());
}

setupCursor();
setupTransitions();
setupSound();
setupNight();
document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', destroy);
