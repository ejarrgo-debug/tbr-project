/**
 * Traces the TBR logo PNG into vector contours for the 3D chrome logo.
 * Run: node scripts/trace-logo.mjs  → writes src/data/logo3d.json
 *
 * Two masks are traced from the artwork: the chrome body and the red blade.
 * Marching squares on the (smoothed) alpha gives sub-pixel contours, which are
 * simplified with Ramer–Douglas–Peucker and grouped into outer shapes + holes.
 * It also stores random points inside each mask for the spark burst.
 */
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src/assets/tbr-logo.png', import.meta.url));
const OUT = fileURLToPath(new URL('../src/data/logo3d.json', import.meta.url));
const W = 900; // working width

const img = sharp(SRC).resize({ width: W });
const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width, h = info.height;

const chrome = new Float32Array(w * h);
const red = new Float32Array(w * h);
for (let i = 0; i < w * h; i++) {
  const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3] / 255;
  const isRed = r > 120 && r > g * 1.8 && r > b * 1.8;
  red[i] = isRed ? a : 0;
  chrome[i] = isRed ? 0 : a;
}

function blur(src, passes = 1) {
  let a = src;
  for (let p = 0; p < passes; p++) {
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        s += a[yy * w + xx]; n++;
      }
      o[y * w + x] = s / n;
    }
    a = o;
  }
  return a;
}

function trace(field, iso = 0.5) {
  const v = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : field[y * w + x]);
  const segs = new Map(); // fromEdgeId -> { to, p }
  const pts = new Map();
  const edgePoint = (id, ax, ay, bx, by) => {
    if (!pts.has(id)) {
      const va = v(ax, ay), vb = v(bx, by);
      const t = va === vb ? 0.5 : (iso - va) / (vb - va);
      pts.set(id, [ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
    return pts.get(id);
  };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const c = [v(x, y) >= iso, v(x + 1, y) >= iso, v(x + 1, y + 1) >= iso, v(x, y + 1) >= iso]; // tl tr br bl
    const idx = (c[0] ? 8 : 0) | (c[1] ? 4 : 0) | (c[2] ? 2 : 0) | (c[3] ? 1 : 0);
    if (idx === 0 || idx === 15) continue;
    const E = {
      T: ['h' + x + ',' + y, x, y, x + 1, y],
      R: ['v' + (x + 1) + ',' + y, x + 1, y, x + 1, y + 1],
      B: ['h' + x + ',' + (y + 1), x, y + 1, x + 1, y + 1],
      L: ['v' + x + ',' + y, x, y, x, y + 1],
    };
    const corner = { T_R: 1, R_B: 2, B_L: 3, L_T: 0, R_T: 1, B_R: 2, L_B: 3, T_L: 0 };
    const cpos = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
    let pairs;
    const center = (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4 >= iso;
    switch (idx) {
      case 1: case 14: pairs = [['L', 'B']]; break;
      case 2: case 13: pairs = [['B', 'R']]; break;
      case 3: case 12: pairs = [['L', 'R']]; break;
      case 4: case 11: pairs = [['T', 'R']]; break;
      case 6: case 9: pairs = [['T', 'B']]; break;
      case 7: case 8: pairs = [['L', 'T']]; break;
      case 5: pairs = center ? [['L', 'T'], ['B', 'R']] : [['L', 'B'], ['T', 'R']]; break; // tr+bl inside
      case 10: pairs = center ? [['T', 'R'], ['L', 'B']] : [['L', 'T'], ['B', 'R']]; break; // tl+br inside
    }
    for (let [e1, e2] of pairs) {
      const p1 = edgePoint(...E[e1]), p2 = edgePoint(...E[e2]);
      const key = e1 + '_' + e2;
      let ref, wantInside;
      if (key in corner) { ref = corner[key]; wantInside = c[ref]; }
      else { ref = c.findIndex(Boolean); wantInside = true; }
      const [rx, ry] = cpos[ref];
      const cross = (p2[0] - p1[0]) * (ry - p1[1]) - (p2[1] - p1[1]) * (rx - p1[0]);
      let a = e1, b = e2;
      if ((cross > 0) !== wantInside) [a, b] = [b, a];
      segs.set(E[a][0], E[b][0]);
    }
  }
  // chain
  const loops = [];
  const seen = new Set();
  for (const start of segs.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    let cur = start;
    while (cur && !seen.has(cur)) { seen.add(cur); loop.push(pts.get(cur)); cur = segs.get(cur); }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}

function rdp(points, eps) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1];
  let max = 0, idx = 0;
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < points.length - 1; i++) {
    const d = Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max > eps) return [...rdp(points.slice(0, idx + 1), eps).slice(0, -1), ...rdp(points.slice(idx), eps)];
  return [points[0], points[points.length - 1]];
}
const simplifyLoop = (loop, eps) => {
  // split closed loop in two halves so RDP has distinct endpoints
  const m = Math.floor(loop.length / 2);
  const a = rdp(loop.slice(0, m + 1), eps), b = rdp([...loop.slice(m), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
};
const area = (l) => { let s = 0; for (let i = 0; i < l.length; i++) { const [x1, y1] = l[i], [x2, y2] = l[(i + 1) % l.length]; s += x1 * y2 - x2 * y1; } return s / 2; };
const inside = ([x, y], poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

function shapes(field) {
  const loops = trace(blur(field, 2)).map((l) => simplifyLoop(l, 0.6)).filter((l) => Math.abs(area(l)) > 12);
  const outerSign = Math.sign(loops.reduce((best, l) => (Math.abs(area(l)) > Math.abs(area(best)) ? l : best), loops[0]) && area(loops.reduce((best, l) => (Math.abs(area(l)) > Math.abs(area(best)) ? l : best), loops[0])));
  const outers = loops.filter((l) => Math.sign(area(l)) === outerSign).map((l) => ({ outer: l, holes: [], a: Math.abs(area(l)) }));
  const holes = loops.filter((l) => Math.sign(area(l)) !== outerSign && Math.abs(area(l)) > 90);
  for (const hole of holes) {
    const candidates = outers.filter((o) => inside(hole[0], o.outer)).sort((p, q) => p.a - q.a);
    if (candidates[0]) candidates[0].holes.push(hole);
  }
  const r = (l) => l.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  return outers.map((o) => ({ outer: r(o.outer), holes: o.holes.map(r) }));
}

function samples(field, n) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 200) {
    const x = Math.random() * w, y = Math.random() * h;
    if (field[(y | 0) * w + (x | 0)] > 0.6) out.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10);
  }
  return out;
}

const result = {
  w, h,
  chrome: shapes(chrome),
  red: shapes(red),
  sparks: { chrome: samples(chrome, 5200), red: samples(red, 700) },
};
writeFileSync(OUT, JSON.stringify(result));
const count = (s) => s.reduce((n, o) => n + o.outer.length + o.holes.reduce((m, hh) => m + hh.length, 0), 0);
console.log(`logo3d: ${w}x${h}, chrome ${result.chrome.length} shapes / ${count(result.chrome)} pts, red ${result.red.length} shapes / ${count(result.red)} pts`);
