/**
 * Athlete walkout sequence (see components/Walkout.astro).
 * ~4.6s, once per athlete per session, skippable, never under reduced motion.
 */
import gsap from 'gsap';
import { sound } from './sound';

export function runWalkout(el: HTMLElement, opts: { onDone?: () => void; force?: boolean; lenis?: { stop(): void; start(): void } | null }) {
  const root = document.documentElement;
  const id = el.dataset.walkout || 'x';
  const key = `tbr-walkout-${id}`;
  try { if (sessionStorage.getItem(key) && !opts.force) return () => {}; sessionStorage.setItem(key, '1'); } catch {}
  // a replay starts from the untouched markup
  gsap.set(el.querySelectorAll('*'), { clearProps: 'all' });

  root.classList.add('walkout-on');
  opts.lenis?.stop();
  const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
  const qa = (s: string) => el.querySelectorAll(s);
  const chars = qa('.wo__ch').length ? qa('.wo__ch') : qa('.wo__wi');
  const rtl = getComputedStyle(el).direction === 'rtl';

  /* sparks burst on the slam */
  const cv = q<HTMLCanvasElement>('.wo__sparks');
  const g = cv.getContext('2d')!;
  const dpr = Math.min(devicePixelRatio, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.scale(dpr, dpr);
  type P = { x: number; y: number; vx: number; vy: number; life: number; red: boolean; s: number };
  const ps: P[] = [];
  const burst = () => {
    const cx = innerWidth / 2, cy = innerHeight * 0.5;
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 16;
      ps.push({ x: cx + (Math.random() - 0.5) * innerWidth * 0.5, y: cy + (Math.random() - 0.5) * 60, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, life: 1, red: Math.random() < 0.45, s: 1 + Math.random() * 2.5 });
    }
  };
  const draw = () => {
    g.clearRect(0, 0, innerWidth, innerHeight);
    g.globalCompositeOperation = 'lighter';
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.vy += 0.35; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.life -= 0.012;
      if (p.life <= 0) { ps.splice(i, 1); continue; }
      g.strokeStyle = p.red ? `rgba(255,59,75,${p.life})` : `rgba(255,245,225,${p.life})`;
      g.lineWidth = p.s;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6); g.stroke();
    }
  };
  gsap.ticker.add(draw);

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.call(() => sound.play('riser', 0.9), [], 0)
    .to(q('.wo__smoke'), { opacity: 1, duration: 2 }, 0)
    .to(q('.wo__presents'), { opacity: 1, letterSpacing: rtl ? '0em' : '0.6em', duration: 1.4, ease: 'power2.out' }, 0.2)
    .to(q('.wo__spot--a'), { opacity: 1, rotate: 18, duration: 1.6, ease: 'power3.inOut' }, 0.3)
    .to(q('.wo__spot--b'), { opacity: 1, rotate: -18, duration: 1.6, ease: 'power3.inOut' }, 0.45)
    .to(q('.wo__tunnel'), { opacity: 1, duration: 0.4 }, 0.9)
    .to(q('.wo__crest'), { opacity: 0.1, scale: 1.1, duration: 2, ease: 'power2.out' }, 0.8)
    .to(q('.wo__presents'), { opacity: 0, duration: 0.3 }, 1.8)
    .to(q('.wo__tunnel'), { opacity: 0, duration: 0.25 }, 2.0)
    // the slam
    .fromTo(chars, { opacity: 0, scale: 3.4, filter: 'blur(18px)', yPercent: -20 }, { opacity: 1, scale: 1, filter: 'blur(0px)', yPercent: 0, duration: 0.5, stagger: { each: 0.035, from: 'center' }, ease: 'power4.out' }, 2.05)
    .call(() => { sound.play('boom', 1); sound.play('cheer', 0.8); burst(); }, [], 2.25)
    .fromTo(q('.wo__flash'), { opacity: 0.85 }, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 2.25)
    .fromTo(q('.wo__stage'), { x: -14 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.2, 0.25)' }, 2.25)
    .to(q('.wo__seat'), { opacity: 1, duration: 0.5 }, 2.5)
    .to(q('.wo__nick'), { opacity: 1, y: 0, duration: 0.6 }, 2.6)
    .fromTo(q('.wo__facts'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6 }, 2.75)
    .to([q('.wo__spot--a'), q('.wo__spot--b')], { rotate: 0, duration: 1.4, ease: 'power2.inOut' }, 2.3)
    // exit: the blade cuts the scene open
    .to(q('.wo__slash'), { scaleY: 1, duration: 0.4, ease: 'power4.inOut' }, 3.85)
    .call(() => sound.play('whoosh', 0.9), [], 3.9)
    .set([q('.wo__half--a'), q('.wo__half--b')], { opacity: 1 }, 4.2)
    .set([q('.wo__bg'), q('.wo__stage'), q('.wo__smoke'), q('.wo__spot--a'), q('.wo__spot--b'), q('.wo__crest'), q('.wo__slash'), q('.wo__tunnel')], { opacity: 0 }, 4.2)
    .to(q('.wo__half--a'), { xPercent: -100, yPercent: 8, duration: 0.9, ease: 'expo.inOut' }, 4.2)
    .to(q('.wo__half--b'), { xPercent: 100, yPercent: -8, duration: 0.9, ease: 'expo.inOut' }, 4.2);

  const done = () => {
    gsap.ticker.remove(draw);
    root.classList.remove('walkout-on');
    opts.lenis?.start();
    opts.onDone?.();
    removeEventListener('keydown', skip);
    el.removeEventListener('click', skip);
  };
  const skip = () => { if (tl.progress() < 0.9) tl.seek(4.2); };
  tl.call(done, [], 5.15);
  el.addEventListener('click', skip);
  addEventListener('keydown', skip);
  return () => { tl.kill(); done(); };
}
