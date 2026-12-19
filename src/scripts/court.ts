/**
 * THE LIVE COURT
 * A floodlit half court drawn in perspective, with two players (A: chrome,
 * B: blade red) running endless 1v1 possessions as broadcast tracking trails.
 * Pure canvas 2D, ~0 dependencies. Pauses offscreen; static under reduced motion.
 */
type V2 = { x: number; z: number };

const COURT = { w: 15, d: 14, rimZ: 1.575, paintW: 4.9, ftZ: 5.8, ftR: 1.8, threeR: 6.75, cornerX: 6.6, cornerZ: 2.99 };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const bez = (p0: V2, p1: V2, p2: V2, p3: V2, t: number): V2 => {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    z: u * u * u * p0.z + 3 * u * u * t * p1.z + 3 * u * t * t * p2.z + t * t * t * p3.z,
  };
};

export function initCourt(canvas: HTMLCanvasElement, { reduced = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  let W = 0, H = 0, dpr = 1;
  const cam = { x: 0, y: 7.5, z: 21, pitch: 0.42, fov: 1 };
  const camTarget = { x: 0 };

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cam.fov = Math.max(W, H * 1.3) * 0.95;
  };

  const project = (x: number, y: number, z: number) => {
    const vx = x - cam.x, vy = y - cam.y, vz = z - cam.z;
    const s = Math.sin(cam.pitch), c = Math.cos(cam.pitch);
    // forward = (0,-s,-c), up = (0,c,-s)
    const zc = vy * -s + vz * -c;
    const yc = vy * c + vz * -s;
    const k = cam.fov / Math.max(zc, 0.1);
    return { x: W / 2 + vx * k, y: H * 0.56 - yc * k, k };
  };

  const line = (pts: [number, number][], y = 0) => {
    ctx.beginPath();
    pts.forEach(([x, z], i) => { const p = project(x, y, z); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.stroke();
  };
  const arc = (cx: number, cz: number, r: number, a0: number, a1: number, n = 48) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    line(pts);
  };

  const drawCourt = () => {
    // floor glow under the floodlight
    const c = project(0, 0, 4.5);
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(240,240,246,0.10)');
    g.addColorStop(0.5, 'rgba(240,240,246,0.03)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(233,233,238,0.32)';
    const hw = COURT.w / 2;
    line([[-hw, COURT.d], [-hw, 0], [hw, 0], [hw, COURT.d]]);
    line([[-hw, COURT.d], [hw, COURT.d]]);
    const pw = COURT.paintW / 2;
    line([[-pw, 0], [-pw, COURT.ftZ], [pw, COURT.ftZ], [pw, 0]]);
    arc(0, COURT.ftZ, COURT.ftR, 0, Math.PI);
    ctx.setLineDash([6, 8]); arc(0, COURT.ftZ, COURT.ftR, Math.PI, Math.PI * 2); ctx.setLineDash([]);
    // three-point line
    const a0 = Math.asin((COURT.cornerZ - COURT.rimZ) / COURT.threeR);
    line([[-COURT.cornerX, 0], [-COURT.cornerX, COURT.cornerZ]]);
    line([[COURT.cornerX, 0], [COURT.cornerX, COURT.cornerZ]]);
    arc(0, COURT.rimZ, COURT.threeR, a0, Math.PI - a0, 80);
    // centre circle (half)
    arc(0, COURT.d, 1.8, Math.PI, Math.PI * 2);
    // backboard + rim
    ctx.strokeStyle = 'rgba(233,233,238,0.55)'; ctx.lineWidth = 2;
    line([[-0.9, 1.2], [0.9, 1.2]], 3.05);
    line([[-0.9, 1.2], [-0.9, 1.2]], 3.05);
    const bb = [project(-0.9, 2.9, 1.2), project(0.9, 2.9, 1.2), project(0.9, 3.95, 1.2), project(-0.9, 3.95, 1.2)];
    ctx.beginPath(); bb.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke();
    // pole shadow
    ctx.strokeStyle = 'rgba(233,233,238,0.18)'; line([[0, 0.2], [0, 1.2]], 0);
  };

  const rimPts = () => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(project(Math.cos(a) * 0.23, 3.05, COURT.rimZ + Math.sin(a) * 0.23)); }
    return pts;
  };

  // ---------- possessions ----------
  type Poss = { path: [V2, V2, V2, V2]; dur: number; shot: number; t0: number; n: number };
  let poss: Poss;
  let possN = 0;
  const trailA: V2[] = []; const trailB: V2[] = [];
  let B: V2 = { x: 0, z: 4 };
  let flash = 0;

  const newPossession = (t: number) => {
    possN++;
    const side = Math.random() < 0.5 ? -1 : 1;
    const start = { x: rand(-3, 3), z: rand(8.5, 10.5) };
    const p1 = { x: start.x + side * rand(2, 4), z: rand(6.5, 8.5) };
    const p2 = { x: -side * rand(1, 4.5), z: rand(3, 5.5) };
    const end = Math.random() < 0.55 ? { x: rand(-1.2, 1.2), z: rand(1.2, 2.4) } : { x: side * rand(2.5, 5), z: rand(3.5, 6.5) };
    poss = { path: [start, p1, p2, end], dur: rand(3.6, 5), shot: 0.9, t0: t, n: possN };
    trailA.length = 0; trailB.length = 0;
    B = { x: start.x * 0.7, z: start.z - 1.6 };
  };

  const playerDot = (p: V2, color: string, glow: string, tag: string) => {
    const s = project(p.x, 0, p.z);
    const r = Math.max(4, s.k * 0.22);
    ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(s.x, s.y, r * 3.2, r * 1.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(s.x, s.y, r, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    // vertical "player" stem, like a tracking marker
    const top = project(p.x, 1.9, p.z);
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    ctx.fillStyle = color; ctx.font = '600 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    ctx.fillText(tag, top.x, top.y - 8);
  };

  const trail = (pts: V2[], rgb: string) => {
    for (let i = 1; i < pts.length; i++) {
      const a = project(pts[i - 1].x, 0, pts[i - 1].z), b = project(pts[i].x, 0, pts[i].z);
      ctx.strokeStyle = `rgba(${rgb},${(i / pts.length) * 0.85})`;
      ctx.lineWidth = 1 + (i / pts.length) * 2.2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  };

  let running = true; let raf = 0; let last = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    cam.x += (camTarget.x - cam.x) * 0.04;
    ctx.clearRect(0, 0, W, H);
    drawCourt();

    const local = (t - poss.t0) / poss.dur;
    const k = Math.min(1, local);
    const A = bez(...poss.path, ease(k));
    // defender: stays between attacker and rim, reacting a beat late
    const rim = { x: 0, z: COURT.rimZ };
    const dx = rim.x - A.x, dz = rim.z - A.z; const dl = Math.hypot(dx, dz) || 1;
    const want = { x: A.x + (dx / dl) * 1.15, z: A.z + (dz / dl) * 1.15 };
    B.x += (want.x - B.x) * Math.min(1, dt * 4.2);
    B.z += (want.z - B.z) * Math.min(1, dt * 4.2);
    if (local < 1) { trailA.push({ ...A }); trailB.push({ ...B }); }
    if (trailA.length > 70) { trailA.shift(); trailB.shift(); }
    trail(trailB, '227,24,44');
    trail(trailA, '233,233,238');

    // the shot
    const st = (t - poss.t0 - poss.dur) / poss.shot;
    const rp = rimPts();
    if (st > 0 && st < 1) {
      const end = poss.path[3];
      const h = 2.2 + Math.sin(st * Math.PI) * (1.6 + Math.hypot(end.x, end.z - rim.z) * 0.35);
      const bx = end.x + (rim.x - end.x) * st, bz = end.z + (rim.z - end.z) * st;
      const bp = project(bx, h * (1 - st) + 3.05 * st + Math.sin(st * Math.PI) * 1.2, bz);
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(255,59,75,0.9)'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(bp.x, bp.y, Math.max(3, bp.k * 0.12), 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    if (st >= 1 && flash === 0) flash = 1;
    // rim
    ctx.strokeStyle = `rgba(255,59,75,${0.75 + flash * 0.25})`; ctx.lineWidth = 2.5 + flash * 3;
    ctx.shadowColor = 'rgba(227,24,44,0.9)'; ctx.shadowBlur = 12 + flash * 40;
    ctx.beginPath(); rp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.shadowBlur = 0;
    flash = Math.max(0, flash - dt * 1.4);

    playerDot(B, '#e3182c', 'rgba(227,24,44,0.16)', 'B');
    playerDot(A, '#e9e9ee', 'rgba(233,233,238,0.14)', 'A');

    // broadcast HUD
    ctx.fillStyle = 'rgba(141,142,152,0.9)'; ctx.font = '500 11px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    const clock = Math.max(0, Math.min(poss.dur + poss.shot, t - poss.t0));
    ctx.fillText(`POSSESSION ${String(poss.n).padStart(3, '0')}  ·  ${clock.toFixed(1).padStart(4, '0')}s  ·  TRACKING`, 20, H - 20);

    if (t - poss.t0 > poss.dur + poss.shot + 1.1) newPossession(t);
  };

  const onMove = (e: PointerEvent) => { camTarget.x = ((e.clientX / innerWidth) - 0.5) * -3; };
  const io = new IntersectionObserver(([e]) => { running = e.isIntersecting && !document.hidden; last = performance.now(); });
  const onVis = () => { running = !document.hidden; last = performance.now(); };

  resize();
  newPossession(performance.now() / 1000);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  if (reduced) {
    // one still frame: mid-drive, trails visible
    const t = performance.now() / 1000;
    for (let i = 0; i < 60; i++) { poss.t0 = t - (i / 60) * poss.dur * 0.8; }
    frame(performance.now()); cancelAnimationFrame(raf);
    return () => ro.disconnect();
  }
  addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  io.observe(canvas);
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis);
  };
}
