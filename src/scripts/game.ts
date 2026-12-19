/**
 * THE TRIAL — a playable 1v1.
 *
 * You (chrome) move along the arc, drive or step back, cross your defender
 * (red) and shoot with a hold-and-release meter. The defender reads you a beat
 * late and is a touch slower laterally, so a sharp crossover creates space.
 * Make probability = shot range × release quality × (1 − contest).
 * Canvas 2D in the same broadcast style as the live court. No dependencies
 * beyond GSAP (for the call-outs) and the TBR sound engine.
 */
import gsap from 'gsap';
import { sound } from './sound';

type Strings = {
  calls: Record<'swish' | 'make' | 'miss' | 'block' | 'ankles' | 'clock' | 'contested' | 'open' | 'two' | 'one' | 'green', string>;
  verdicts: { min: number; t: string; d: string }[];
};

const RIM = { x: 0, y: 3.05, z: 1.575 };
const THREE_R = 6.75;
const POSSESSIONS = 5;
const SHOT_CLOCK = 8;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function initGame(root: HTMLElement, { reduced = false } = {}) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-game-canvas]')!;
  const stage = root.querySelector<HTMLElement>('[data-game-stage]')!;
  const ctx = canvas.getContext('2d')!;
  const S: Strings = JSON.parse(root.dataset.strings || '{}');
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const hud = $('[data-game-hud]');
  const hudEl = (k: string) => root.querySelector<HTMLElement>(`[data-hud="${k}"]`)!;
  const callEl = $('[data-game-call]');
  const meterEl = $('[data-game-meter]');
  const intro = $('[data-game-intro]');
  const end = $('[data-game-end]');
  const touch = $('[data-game-touch]');
  const isTouch = matchMedia('(hover: none)').matches;
  const rtl = getComputedStyle(root).direction === 'rtl';

  let best = 0;
  try { best = Number(localStorage.getItem('tbr-trial-best') || 0); } catch {}
  hudEl('best').textContent = String(best);

  /* ---------- camera & projection (same rig as the live court) ---------- */
  let W = 0, H = 0, dpr = 1;
  const cam = { x: 0, y: 7.4, z: 19.5, pitch: 0.37, fov: 1, shake: 0 };
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cam.fov = Math.max(W * 0.9, H * 1.25);
  };
  const project = (x: number, y: number, z: number) => {
    const sx = (Math.random() - 0.5) * cam.shake, sy = (Math.random() - 0.5) * cam.shake;
    const vx = x - cam.x, vy = y - cam.y, vz = z - cam.z;
    const s = Math.sin(cam.pitch), c = Math.cos(cam.pitch);
    const zc = vy * -s + vz * -c;
    const yc = vy * c + vz * -s;
    const k = cam.fov / Math.max(zc, 0.1);
    return { x: W / 2 + vx * k + sx, y: H * 0.5 - yc * k + sy, k };
  };
  const path = (pts: [number, number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, y, z], i) => { const p = project(x, y, z); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
  };
  const arcPts = (cx: number, cz: number, r: number, a0: number, a1: number, n = 60): [number, number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r]; });

  /* ---------- state ---------- */
  type Mode = 'idle' | 'play' | 'flight' | 'after' | 'over';
  let mode: Mode = 'idle';
  const me = { th: 0, r: 8.2, vth: 0, vr: 0, jump: 0, phase: 0, rising: false, meter: 0, crossT: 0, crossCd: 0, stride: 0 };
  const d = { th: 0, r: 6.9, jump: 0, stumble: 0, contest: 0, react: 0, stride: 0 };
  const hist: number[] = [];
  let poss = 0, pts = 0, clock = SHOT_CLOCK, flash = 0, netSwing = 0;
  let lastBallY = 1;
  const input = { x: 0, y: 0, shoot: false };
  type Ball = { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  let ball: Ball | null = null;
  let shot: { t: number; dur: number; from: Ball; outcome: 'swish' | 'make' | 'miss' | 'block'; value: number; resolved: boolean } | null = null;
  const sparks: { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; red: boolean }[] = [];

  const pos = (th: number, r: number) => ({ x: Math.sin(th) * r, z: RIM.z + Math.cos(th) * r });
  const beyondArc = () => { const p = pos(me.th, me.r); return me.r > THREE_R || (Math.abs(p.x) > 6.6 && p.z < 2.99); };

  function call(text: string, red = false) {
    callEl.textContent = text;
    callEl.classList.toggle('is-red', red);
    gsap.killTweensOf(callEl);
    gsap.fromTo(callEl, { opacity: 0, scale: 1.6, skewX: -12, filter: 'blur(8px)' }, { opacity: 1, scale: 1, skewX: 0, filter: 'blur(0px)', duration: 0.35, ease: 'expo.out' });
    gsap.to(callEl, { opacity: 0, y: -20, duration: 0.5, delay: 0.9, ease: 'power2.in', onComplete: () => { gsap.set(callEl, { y: 0 }); } });
  }

  function newPossession() {
    poss++;
    me.th = (Math.random() - 0.5) * 0.9; me.r = 7.8; me.vth = 0; me.vr = 0; me.jump = 0; me.rising = false; me.meter = 0; me.crossT = 0;
    d.th = me.th * 0.9; d.r = 6.9; d.jump = 0; d.stumble = 0; d.contest = 0;
    hist.length = 0;
    clock = SHOT_CLOCK; ball = null; shot = null;
    mode = 'play';
    hudEl('poss').textContent = String(poss);
  }

  function start() {
    poss = 0; pts = 0;
    hudEl('pts').textContent = '0';
    intro.hidden = true; end.hidden = true; hud.hidden = false;
    touch.hidden = !isTouch;
    stage.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    canvas.focus({ preventScroll: true });
    sound.crowd(0.8);
    sound.play('horn', 0.6);
    newPossession();
  }

  function finish() {
    mode = 'over';
    hud.hidden = true; touch.hidden = true;
    if (pts > best) { best = pts; try { localStorage.setItem('tbr-trial-best', String(best)); } catch {} }
    hudEl('best').textContent = String(best);
    const v = S.verdicts.find((x) => pts >= x.min) ?? S.verdicts[S.verdicts.length - 1];
    $('[data-game-final]').textContent = String(pts);
    $('[data-game-verdict]').textContent = v.t;
    $('[data-game-verdict-d]').textContent = v.d;
    end.hidden = false;
    sound.play('horn', 0.8);
    if (pts >= 5) sound.play('cheer', 0.9); else sound.play('groan', 0.6);
    sound.crowd(0.35);
    if (!reduced) gsap.from(end.querySelector('.game__panel-in'), { y: 40, opacity: 0, duration: 0.8, ease: 'expo.out' });
  }

  /* ---------- shooting ---------- */
  function rise() {
    if (mode !== 'play' || me.rising) return;
    me.rising = true; me.meter = 0;
    meterEl.classList.add('is-on');
  }
  function release() {
    if (mode !== 'play' || !me.rising) return;
    me.rising = false;
    meterEl.classList.remove('is-on');
    const m = me.meter;
    const q = clamp(1 - Math.abs(m - 0.82) / 0.3, 0, 1);
    const p = pos(me.th, me.r), dp = pos(d.th, d.r);
    // where a good contest would be: just in front of the shooter, toward the rim
    const toRim = Math.hypot(RIM.x - p.x, RIM.z - p.z) || 1;
    const cx = p.x + ((RIM.x - p.x) / toRim) * 0.8, cz = p.z + ((RIM.z - p.z) / toRim) * 0.8;
    const sep = Math.hypot(dp.x - cx, dp.z - cz);
    let c = clamp(1 - (sep - 0.25) / 1.5, 0, 1) * (d.stumble > 0 ? 0.3 : 1) * (0.6 + d.contest * 0.4);
    if (d.r > me.r) c = 0; // beaten: he is behind you
    const base = me.r < 2.3 ? 0.9 : me.r <= THREE_R ? 0.72 : 0.56;
    const prob = base * (0.3 + 0.7 * q) * (1 - 0.75 * c);
    const value = beyondArc() ? 2 : 1;
    let outcome: 'swish' | 'make' | 'miss' | 'block';
    if (c > 0.85 && q < 0.55 && Math.random() < 0.55) outcome = 'block';
    else if (q > 0.88 && c < 0.25) outcome = 'swish';
    else outcome = Math.random() < prob ? (q > 0.7 && Math.random() < 0.6 ? 'swish' : 'make') : 'miss';
    if (q > 0.88) call(S.calls.green);
    else if (c > 0.6) call(S.calls.contested, true);
    else if (c < 0.15) call(S.calls.open);
    const from: Ball = { x: p.x + 0.15, y: 2.35 + me.jump, z: p.z - 0.1, vx: 0, vy: 0, vz: 0 };
    const dist = Math.hypot(RIM.x - from.x, RIM.z - from.z);
    shot = { t: 0, dur: 0.7 + dist * 0.06, from, outcome, value, resolved: false };
    ball = { ...from };
    mode = 'flight';
    sound.play('tap', 0.6, from.x / 8);
  }

  function crossover() {
    if (mode !== 'play' || me.crossCd > 0 || me.rising) return;
    me.crossCd = 1.0; me.crossT = 0.24;
    const dir = input.x !== 0 ? Math.sign(input.x) : (me.vth >= 0 ? -1 : 1);
    me.vth = (dir * 9.5) / Math.max(me.r, 2);
    sound.play('bounce', 1, pos(me.th, me.r).x / 8);
    const dp = pos(d.th, d.r), p = pos(me.th, me.r);
    if (Math.hypot(dp.x - p.x, dp.z - p.z) < 2 && Math.random() < 0.62) {
      d.stumble = 0.75;
      call(S.calls.ankles, true);
      sound.play('cheer', 0.45);
    }
  }

  /* ---------- update ---------- */
  function update(dt: number) {
    cam.shake = Math.max(0, cam.shake - dt * 30);
    flash = Math.max(0, flash - dt * 1.6);
    netSwing = Math.max(0, netSwing - dt * 1.8);
    me.crossCd = Math.max(0, me.crossCd - dt);

    if (mode === 'play') {
      clock -= dt;
      if (clock <= 0) {
        clock = 0; mode = 'after'; me.rising = false; meterEl.classList.remove('is-on');
        call(S.calls.clock, true); sound.play('horn', 0.7); sound.play('groan', 0.4);
        setTimeout(next, 1400);
      }
      // movement
      const moving = !me.rising;
      const tv = moving ? (input.x * 5.4) / Math.max(me.r, 2) : 0;
      if (me.crossT > 0) me.crossT -= dt; else me.vth = lerp(me.vth, tv, Math.min(1, dt * 9));
      me.vr = lerp(me.vr, moving ? input.y * 4.4 : 0, Math.min(1, dt * 8));
      me.th = clamp(me.th + me.vth * dt, -1.32, 1.32);
      me.r = clamp(me.r + me.vr * dt, 1.3, 9.2);
      const p = pos(me.th, me.r);
      if (Math.abs(p.x) > 7.1) me.th = Math.sign(me.th) * Math.asin(7.1 / me.r) || me.th;
      me.stride += (Math.abs(me.vth * me.r) + Math.abs(me.vr)) * dt * 2.2;
      // shooting rise
      if (me.rising) {
        me.meter = Math.min(1.25, me.meter + dt / 0.85);
        me.jump = Math.min(0.75, me.meter * 0.75);
        if (me.meter >= 1.25) release();
      } else if (mode === 'play') me.jump = Math.max(0, me.jump - dt * 3);
      // dribble
      me.phase += dt * (5.5 + Math.abs(me.vth * me.r) * 0.5);
      const by = Math.abs(Math.sin(me.phase)) * 0.95;
      if (by < 0.12 && lastBallY >= 0.12 && !me.rising) sound.play('bounce', 0.35, p.x / 8);
      lastBallY = by;
    } else if (mode === 'flight' || mode === 'after') {
      me.jump = Math.max(0, me.jump - dt * 1.6);
    }

    // defender
    hist.push(me.th);
    const lag = Math.round(0.17 / Math.max(dt, 1 / 120));
    while (hist.length > lag + 1) hist.shift();
    const seenTh = hist[0] ?? me.th;
    d.stumble = Math.max(0, d.stumble - dt);
    const speed = (d.stumble > 0 ? 1.1 : 4.7) / Math.max(d.r, 2);
    const wantTh = seenTh;
    d.th += clamp(wantTh - d.th, -speed * dt, speed * dt);
    const wantR = me.rising || mode === 'flight' ? Math.max(0.9, me.r - 0.75) : Math.max(0.9, me.r - 1.2);
    d.r += clamp(wantR - d.r, -3.6 * dt, 3.6 * dt);
    d.stride += Math.abs(wantTh - d.th) * d.r * dt * 4 + Math.abs(wantR - d.r) * dt * 2;
    if (me.rising) d.react += dt; else d.react = 0;
    const contesting = (me.rising && d.react > 0.2) || (mode === 'flight' && shot && shot.t < 0.4);
    d.contest = lerp(d.contest, contesting && d.stumble <= 0 ? 1 : 0, Math.min(1, dt * 10));
    d.jump = d.contest * 0.55;

    // ball in flight
    if (mode === 'flight' && shot && ball) {
      shot.t += dt;
      const t = Math.min(1, shot.t / shot.dur);
      const f = shot.from;
      if (shot.outcome === 'block' && t > 0.18) {
        if (!shot.resolved) {
          shot.resolved = true; call(S.calls.block, true); sound.play('stamp', 1); sound.play('groan', 0.7); cam.shake = reduced ? 0 : 10;
          ball.vx = (Math.random() - 0.5) * 8; ball.vy = 3; ball.vz = 5;
          setTimeout(next, 1500);
        }
        physics(dt);
      } else if (t < 1 || shot.resolved) {
        if (!shot.resolved) {
          const dist = Math.hypot(RIM.x - f.x, RIM.z - f.z);
          const apex = Math.max(f.y, RIM.y) + 1.1 + dist * 0.17;
          const missOff = shot.outcome === 'miss' ? 0.32 : 0;
          ball.x = lerp(f.x, RIM.x + missOff * Math.sign(f.x || 1) * 0.5, t);
          ball.z = lerp(f.z, RIM.z + missOff, t);
          const lin = lerp(f.y, RIM.y + 0.12, t);
          ball.y = lin + Math.sin(t * Math.PI) * (apex - (f.y + RIM.y) / 2) * 1.0;
        } else physics(dt);
      } else if (!shot.resolved) {
        shot.resolved = true;
        if (shot.outcome === 'miss') {
          sound.play('clang', 1, 0); sound.play('groan', 0.6);
          call(S.calls.miss, true);
          ball.vx = (Math.random() - 0.5) * 5; ball.vy = 2.4; ball.vz = 2.5 + Math.random() * 2;
          cam.shake = reduced ? 0 : 4;
        } else {
          if (shot.outcome === 'make') sound.play('clang', 0.45, 0);
          sound.play('swish', 1, 0); sound.play('cheer', shot.value === 2 ? 1 : 0.7);
          pts += shot.value; hudEl('pts').textContent = String(pts);
          call(`${shot.outcome === 'swish' ? S.calls.swish : S.calls.make} ${shot.value === 2 ? S.calls.two : S.calls.one}`);
          flash = 1; netSwing = 1; cam.shake = reduced ? 0 : 6;
          ball.x = RIM.x; ball.z = RIM.z; ball.y = RIM.y - 0.1; ball.vx = 0; ball.vy = -3; ball.vz = 0.4;
          for (let i = 0; i < (reduced ? 0 : 70); i++) {
            const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 4;
            sparks.push({ x: RIM.x + Math.cos(a) * 0.23, y: RIM.y, z: RIM.z + Math.sin(a) * 0.23, vx: Math.cos(a) * sp, vy: Math.random() * 4, vz: Math.sin(a) * sp + 1, life: 1, red: Math.random() < 0.5 });
          }
        }
        setTimeout(next, 1500);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.life -= dt * 1.1;
      if (s.life <= 0 || s.y < 0) sparks.splice(i, 1);
    }
    const p = pos(me.th, me.r);
    cam.x = lerp(cam.x, p.x * 0.45, Math.min(1, dt * 3));
  }

  function physics(dt: number) {
    if (!ball) return;
    ball.vy -= 9.8 * dt;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
    if (ball.y < 0.12) { ball.y = 0.12; if (ball.vy < -1) sound.play('bounce', Math.min(1, -ball.vy / 6), ball.x / 8); ball.vy = -ball.vy * 0.55; ball.vx *= 0.8; ball.vz *= 0.8; }
  }

  function next() {
    if (mode === 'over' || mode === 'idle') return;
    if (poss >= POSSESSIONS) finish(); else newPossession();
  }

  /* ---------- render ---------- */
  function court() {
    const glowC = project(0, 0, 5);
    const g = ctx.createRadialGradient(glowC.x, glowC.y, 0, glowC.x, glowC.y, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(240,240,246,0.12)'); g.addColorStop(0.6, 'rgba(240,240,246,0.025)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // floor planks: faint lines receding
    ctx.strokeStyle = 'rgba(233,233,238,0.035)'; ctx.lineWidth = 1;
    for (let x = -7.5; x <= 7.5; x += 0.5) { path([[x, 0, 0], [x, 0, 14]]); ctx.stroke(); }
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(233,233,238,0.38)';
    path([[-7.5, 0, 14], [-7.5, 0, 0], [7.5, 0, 0], [7.5, 0, 14]]); ctx.stroke();
    path([[-2.45, 0, 0], [-2.45, 0, 5.8], [2.45, 0, 5.8], [2.45, 0, 0]]); ctx.stroke();
    path(arcPts(0, 5.8, 1.8, 0, Math.PI)); ctx.stroke();
    // paint tint
    ctx.fillStyle = 'rgba(227,24,44,0.05)';
    path([[-2.45, 0, 0], [-2.45, 0, 5.8], [2.45, 0, 5.8], [2.45, 0, 0]]); ctx.fill();
    // three-point line glows red when you are in 2-point territory
    const out = mode !== 'idle' && beyondArc();
    ctx.strokeStyle = out ? 'rgba(255,59,75,0.95)' : 'rgba(233,233,238,0.38)';
    ctx.lineWidth = out ? 3 : 1.6;
    if (out) { ctx.shadowColor = 'rgba(227,24,44,0.9)'; ctx.shadowBlur = 16; }
    const a0 = Math.asin((2.99 - RIM.z) / THREE_R);
    path([[-6.6, 0, 0], [-6.6, 0, 2.99], ...arcPts(0, RIM.z, THREE_R, Math.PI - a0, a0, 80), [6.6, 0, 2.99], [6.6, 0, 0]]); ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function hoop() {
    ctx.strokeStyle = 'rgba(233,233,238,0.6)'; ctx.lineWidth = 2;
    const bb: [number, number, number][] = [[-0.9, 2.9, 1.2], [0.9, 2.9, 1.2], [0.9, 3.95, 1.2], [-0.9, 3.95, 1.2], [-0.9, 2.9, 1.2]];
    ctx.fillStyle = 'rgba(233,233,238,0.04)'; path(bb); ctx.fill(); ctx.stroke();
    path([[-0.3, 3.05, 1.2], [-0.3, 3.5, 1.2], [0.3, 3.5, 1.2], [0.3, 3.05, 1.2]]); ctx.stroke();
    ctx.strokeStyle = 'rgba(233,233,238,0.2)'; path([[0, 3.0, 1.2], [0, 0, 0.2]]); ctx.stroke();
  }

  function rimFront(front: boolean) {
    // net
    const sw = Math.sin(performance.now() / 60) * netSwing * 0.06;
    ctx.strokeStyle = 'rgba(233,233,238,0.45)'; ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const top = project(RIM.x + Math.cos(a) * 0.23, RIM.y, RIM.z + Math.sin(a) * 0.23);
      const bot = project(RIM.x + Math.cos(a) * 0.13 + sw, RIM.y - 0.42 - netSwing * 0.08, RIM.z + Math.sin(a) * 0.13);
      if ((Math.sin(a) > 0) === front) { ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke(); }
    }
    ctx.strokeStyle = `rgba(255,59,75,${0.8 + flash * 0.2})`; ctx.lineWidth = 2.6 + flash * 3;
    ctx.shadowColor = 'rgba(227,24,44,0.9)'; ctx.shadowBlur = 10 + flash * 40;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (front ? 0 : Math.PI) + (i / 24) * Math.PI;
      const p = project(RIM.x + Math.cos(a) * 0.23, RIM.y, RIM.z + Math.sin(a) * 0.23);
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    }
    ctx.stroke(); ctx.shadowBlur = 0;
  }

  function figure(x: number, z: number, jump: number, stride: number, kind: 'me' | 'd') {
    const isMe = kind === 'me';
    const foot = project(x, 0, z);
    const k = foot.k;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.ellipse(foot.x, foot.y, k * (0.42 - jump * 0.15), k * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isMe ? 'rgba(233,233,238,0.10)' : 'rgba(227,24,44,0.16)';
    ctx.beginPath(); ctx.ellipse(foot.x, foot.y, k * 0.9, k * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    const y0 = jump;
    const crouch = isMe ? 0 : 0.12 * (1 - d.contest);
    const hip = project(x, 0.95 - crouch + y0, z);
    const sh = project(x, 1.5 - crouch + y0, z);
    const head = project(x, 1.74 - crouch + y0, z);
    const sA = Math.sin(stride) * 0.22, sB = -sA;
    const grad = ctx.createLinearGradient(0, head.y, 0, foot.y);
    if (isMe) { grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.45, '#c9cad1'); grad.addColorStop(0.55, '#6d6f78'); grad.addColorStop(1, '#e4e5ea'); }
    else { grad.addColorStop(0, '#ff5a67'); grad.addColorStop(0.5, '#e3182c'); grad.addColorStop(1, '#7d0a16'); }
    ctx.strokeStyle = grad; ctx.fillStyle = grad; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // legs
    ctx.lineWidth = k * 0.13;
    const legSpread = isMe ? 0.16 : 0.3;
    [[-legSpread, sA], [legSpread, sB]].forEach(([lx, lz]) => {
      const kn = project(x + lx * 0.9, 0.5 + y0 * 0.6 - crouch * 0.5, z + lz * 0.5 - 0.05);
      const ft = project(x + lx, Math.max(0, y0 - 0.25) + 0.02, z + lz);
      ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(kn.x, kn.y); ctx.lineTo(ft.x, ft.y); ctx.stroke();
    });
    // torso
    ctx.lineWidth = k * 0.3;
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(sh.x, sh.y); ctx.stroke();
    // head
    ctx.beginPath(); ctx.arc(head.x, head.y - k * 0.04, k * 0.11, 0, Math.PI * 2); ctx.fill();
    // arms
    ctx.lineWidth = k * 0.09;
    const arm = (hx: number, hy: number, hz: number) => {
      const s = project(x + Math.sign(hx) * 0.2, 1.45 - crouch + y0, z);
      const el = project(x + hx * 0.6, (1.45 - crouch + y0 + hy) / 2, z + hz * 0.5);
      const h = project(x + hx, hy, z + hz);
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(el.x, el.y); ctx.lineTo(h.x, h.y); ctx.stroke();
    };
    if (isMe) {
      if (me.rising || mode === 'flight') { arm(0.15, 2.25 + y0, -0.15); arm(-0.1, 2.15 + y0, -0.1); }
      else { arm(0.38, 0.95 + Math.abs(Math.sin(me.phase)) * 0.3, -0.1); arm(-0.35, 1.1, 0); }
    } else {
      const up = d.contest;
      arm(0.55 - up * 0.35, lerp(1.35, 2.75, up) + y0 * 0.4, lerp(0.2, -0.3, up));
      arm(-0.55, 1.3 - crouch + y0 * 0.3, 0.2);
    }
    // tag
    ctx.font = `600 ${Math.max(9, Math.min(12, k * 0.12))}px JetBrains Mono, monospace`; ctx.textAlign = 'center';
    ctx.fillStyle = isMe ? 'rgba(233,233,238,0.85)' : 'rgba(255,90,103,0.95)';
    ctx.fillText(isMe ? 'A' : 'B', head.x, head.y - k * 0.28);
    return head;
  }

  function drawBall(b: { x: number; y: number; z: number }) {
    const p = project(b.x, b.y, b.z);
    const r = Math.max(3, p.k * 0.12);
    const sh = project(b.x, 0, b.z);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, '#ffb07a'); g.addColorStop(0.6, '#d9541e'); g.addColorStop(1, '#6e2208');
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(255,59,75,0.6)'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(20,6,2,0.7)'; ctx.lineWidth = Math.max(0.6, r * 0.12);
    ctx.beginPath(); ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x + r, p.y); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.45, r, 0, 0, Math.PI * 2); ctx.stroke();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    court();
    hoop();
    rimFront(false);
    const mp = pos(me.th, me.r), dp = pos(d.th, d.r);
    const ballNow = mode === 'play' || mode === 'idle'
      ? { x: mp.x + 0.38, y: me.rising ? 2.25 + me.jump : 0.12 + Math.abs(Math.sin(me.phase)) * 0.95, z: mp.z - 0.1 }
      : ball;
    const ballBehindRim = !!ballNow && ballNow.z < RIM.z && ballNow.y > 2.5;
    if (ballNow && ballBehindRim) drawBall(ballNow);
    // depth sort: further (smaller z) first
    const actors = [
      { z: dp.z, draw: () => figure(dp.x, dp.z, d.jump, d.stride, 'd') },
      { z: mp.z, draw: () => {
        const head = figure(mp.x, mp.z, me.jump, me.stride, 'me');
        if (me.rising) {
          const rect = canvas.getBoundingClientRect();
          meterEl.style.left = `${head.x + (rtl ? -46 : 36)}px`;
          meterEl.style.top = `${clamp(head.y - 70, 8, rect.height - 120)}px`;
          meterEl.style.setProperty('--m', `${Math.min(100, (me.meter / 1) * 100)}%`);
        }
      } },
    ].sort((a, b) => a.z - b.z);
    actors.forEach((a) => a.draw());
    if (ballNow && !ballBehindRim) drawBall(ballNow);
    rimFront(true);
    // sparks
    for (const s of sparks) {
      const p = project(s.x, s.y, s.z);
      ctx.fillStyle = s.red ? `rgba(255,59,75,${s.life})` : `rgba(255,250,240,${s.life})`;
      ctx.fillRect(p.x, p.y, 2, 2);
    }
    // shot clock bar along the baseline
    if (mode === 'play') {
      const f = clock / SHOT_CLOCK;
      ctx.fillStyle = f < 0.3 ? 'rgba(255,59,75,0.9)' : 'rgba(233,233,238,0.5)';
      ctx.fillRect(W / 2 - (W * 0.3 * f), H - 6, W * 0.6 * f, 3);
    }
  }

  /* ---------- loop ---------- */
  let last = performance.now(); let visible = false;
  const tick = () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    if (mode !== 'idle' && mode !== 'over') update(dt);
    else { me.phase += dt * 4; me.stride += dt * 0.5; d.stride += dt * 0.3; const p = pos(me.th, me.r); cam.x = lerp(cam.x, p.x * 0.45, 0.05); me.th = Math.sin(now / 1800) * 0.5; d.th = Math.sin((now - 250) / 1800) * 0.48; }
    if (mode === 'play') {
      hudEl('clock').textContent = clock.toFixed(1);
      hudEl('clock').parentElement!.classList.toggle('is-low', clock < 3);
    }
    render();
  };
  gsap.ticker.add(tick);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); });
  io.observe(stage);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize();

  /* ---------- input ---------- */
  const keys = new Set<string>();
  const syncKeys = () => {
    const L = keys.has('ArrowLeft') || keys.has('a'), R = keys.has('ArrowRight') || keys.has('d');
    const U = keys.has('ArrowUp') || keys.has('w'), D = keys.has('ArrowDown') || keys.has('s');
    // screen-left is court-left; in RTL the court is not mirrored, so keys stay physical
    input.x = (R ? 1 : 0) - (L ? 1 : 0);
    input.y = (D ? 1 : 0) - (U ? 1 : 0);
  };
  const active = () => mode !== 'idle' && mode !== 'over' && visible;
  const onDown = (e: KeyboardEvent) => {
    if (!active()) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 's', 'Shift'].includes(k)) e.preventDefault();
    if (k === ' ') { if (!e.repeat) rise(); return; }
    if (k === 'Shift') { crossover(); return; }
    keys.add(k); syncKeys();
  };
  const onUp = (e: KeyboardEvent) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === ' ') { if (active()) { e.preventDefault(); release(); } return; }
    keys.delete(k); syncKeys();
  };
  addEventListener('keydown', onDown);
  addEventListener('keyup', onUp);

  // pointer: drag on the court to move; mouse users can also click-hold to shoot
  let drag: { id: number; x: number; y: number } | null = null;
  const onPDown = (e: PointerEvent) => {
    if (!active()) return;
    if (e.pointerType === 'mouse') { rise(); return; }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  };
  const onPMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && active() && !me.rising && !keys.size) {
      const r = canvas.getBoundingClientRect();
      const target = ((e.clientX - r.left) / r.width - 0.5) * 2.4; // aim the arc angle with the mouse
      input.x = clamp((target - me.th) * 3, -1, 1);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    input.x = clamp((e.clientX - drag.x) / 50, -1, 1);
    input.y = clamp((e.clientY - drag.y) / 50, -1, 1);
  };
  const onPUp = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') { if (active()) release(); return; }
    if (drag && e.pointerId === drag.id) { drag = null; input.x = 0; input.y = 0; }
  };
  const onPLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !keys.size) input.x = 0; };
  canvas.addEventListener('pointerdown', onPDown);
  canvas.addEventListener('pointermove', onPMove);
  canvas.addEventListener('pointerup', onPUp);
  canvas.addEventListener('pointercancel', onPUp);
  canvas.addEventListener('pointerleave', onPLeave);

  const shootBtn = root.querySelector<HTMLElement>('[data-game-shoot]')!;
  const crossBtn = root.querySelector<HTMLElement>('[data-game-cross]')!;
  const sDown = (e: PointerEvent) => { e.preventDefault(); shootBtn.classList.add('is-down'); rise(); };
  const sUp = () => { shootBtn.classList.remove('is-down'); release(); };
  shootBtn.addEventListener('pointerdown', sDown);
  shootBtn.addEventListener('pointerup', sUp);
  shootBtn.addEventListener('pointercancel', sUp);
  const cDown = (e: PointerEvent) => { e.preventDefault(); crossover(); };
  crossBtn.addEventListener('pointerdown', cDown);

  const startBtns = root.querySelectorAll<HTMLElement>('[data-game-start]');
  startBtns.forEach((b) => b.addEventListener('click', start));

  return () => {
    gsap.ticker.remove(tick); io.disconnect(); ro.disconnect();
    removeEventListener('keydown', onDown); removeEventListener('keyup', onUp);
    startBtns.forEach((b) => b.removeEventListener('click', start));
    gsap.killTweensOf(callEl);
  };
}
