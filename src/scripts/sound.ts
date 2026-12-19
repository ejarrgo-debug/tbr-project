/**
 * TBR sound design. Everything is synthesized with WebAudio at runtime:
 * no samples to license, nothing to download until the visitor turns sound on.
 * Muted by default; the choice is remembered in localStorage.
 *
 * Palette: hardwood dribble, rim clang, net swish, arena horn, crowd bed and
 * swells, a sub "boom" for walkouts, and a blade whoosh for page changes.
 */
type Name = 'bounce' | 'tap' | 'tick' | 'clang' | 'swish' | 'whoosh' | 'boom' | 'horn' | 'cheer' | 'groan' | 'clunk' | 'riser' | 'stamp';

const KEY = 'tbr-sound';
let ctx: AudioContext | null = null;
let master: GainNode;
let fx: GainNode; // dry bus
let verb: ConvolverNode;
let verbSend: GainNode;
let crowdGain: GainNode | null = null;
let crowdLevel = 0.05;
let enabled = false;
let noiseBuf: AudioBuffer;
const listeners = new Set<(on: boolean) => void>();

try { enabled = localStorage.getItem(KEY) === 'on'; } catch {}

function boot() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  master = ctx.createGain(); master.gain.value = 0;
  fx = ctx.createGain(); fx.gain.value = 1;
  verb = ctx.createConvolver(); verb.buffer = impulse(2.6, 2.4);
  verbSend = ctx.createGain(); verbSend.gain.value = 0.28;
  fx.connect(master); fx.connect(verbSend); verbSend.connect(verb); verb.connect(master);
  master.connect(comp); comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

/** A big empty arena: decaying stereo noise with a darker tail. */
function impulse(seconds: number, decay: number) {
  const c = ctx!; const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp += ((Math.random() * 2 - 1) - lp) * (0.9 - t * 0.75); // gets darker as it decays
      d[i] = lp * Math.pow(1 - t, decay) * (i < c.sampleRate * 0.012 ? i / (c.sampleRate * 0.012) : 1);
    }
  }
  return buf;
}

const now = () => ctx!.currentTime;
function env(g: GainNode, t: number, a: number, peak: number, d: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function noise(t: number, dur: number) {
  const s = ctx!.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s;
}
function osc(type: OscillatorType, f: number, t: number, dur: number) {
  const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + 0.05); return o;
}
function pan(x: number) { const p = ctx!.createStereoPanner(); p.pan.value = x; return p; }
function out(node: AudioNode, wet = true) { node.connect(wet ? fx : master); }

const voices: Record<Name, (v: number, p: number) => void> = {
  /** Ball on hardwood: a pitched body thump plus the leather slap. */
  bounce(v, p) {
    const t = now(); const P = pan(p);
    const o = osc('sine', 150 + Math.random() * 12, t, 0.25); o.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    const g = ctx!.createGain(); env(g, t, 0.002, 0.9 * v, 0.2);
    const n = noise(t, 0.06); const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 1.1;
    const ng = ctx!.createGain(); env(ng, t, 0.001, 0.45 * v, 0.045);
    o.connect(g).connect(P); n.connect(bp).connect(ng).connect(P); out(P);
  },
  /** UI press: a smaller, drier bounce. */
  tap(v, p) { voices.bounce(v * 0.45, p); },
  /** Hover tick: a tiny bright click. */
  tick(v, p) {
    const t = now(); const n = noise(t, 0.02); const hp = ctx!.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200;
    const g = ctx!.createGain(); env(g, t, 0.001, 0.12 * v, 0.018); n.connect(hp).connect(g).connect(pan(p)); out(g, false);
  },
  /** Rim clang: inharmonic metal partials, each with its own decay. */
  clang(v, p) {
    const t = now(); const P = pan(p); const base = 380 + Math.random() * 40;
    [[1, 1, 0.9], [2.32, 0.55, 0.6], [4.25, 0.35, 0.42], [5.4, 0.2, 0.3], [8.9, 0.1, 0.18]].forEach(([m, a, d]) => {
      const o = osc('sine', base * m, t, d + 0.1); const g = ctx!.createGain(); env(g, t, 0.001, a * 0.5 * v, d); o.connect(g).connect(P);
    });
    const n = noise(t, 0.05); const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3000; bp.Q.value = 2;
    const ng = ctx!.createGain(); env(ng, t, 0.001, 0.5 * v, 0.04); n.connect(bp).connect(ng).connect(P);
    out(P);
  },
  /** Net swish: filtered noise sweeping down, quick in, soft out. */
  swish(v, p) {
    const t = now(); const n = noise(t, 0.5); const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(7000, t); bp.frequency.exponentialRampToValueAtTime(1800, t + 0.38);
    const g = ctx!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    n.connect(bp).connect(g).connect(pan(p)); out(g);
  },
  /** Blade whoosh across the stereo field (page transitions). */
  whoosh(v) {
    const t = now(); const n = noise(t, 0.8); const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.38); bp.frequency.exponentialRampToValueAtTime(500, t + 0.75);
    const P = ctx!.createStereoPanner(); P.pan.setValueAtTime(-0.9, t); P.pan.linearRampToValueAtTime(0.9, t + 0.7);
    const g = ctx!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.34); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
    n.connect(bp).connect(g).connect(P); out(P);
  },
  /** Walkout impact: sub drop, saturated body, noise blast, long arena tail. */
  boom(v) {
    const t = now();
    const o = osc('sine', 120, t, 1.6); o.frequency.exponentialRampToValueAtTime(34, t + 0.9);
    const sh = ctx!.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x * 3); }
    sh.curve = curve;
    const g = ctx!.createGain(); env(g, t, 0.004, 0.95 * v, 1.4);
    const n = noise(t, 0.4); const lp = ctx!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(6000, t); lp.frequency.exponentialRampToValueAtTime(200, t + 0.35);
    const ng = ctx!.createGain(); env(ng, t, 0.002, 0.6 * v, 0.35);
    o.connect(sh).connect(g); n.connect(lp).connect(ng);
    out(g); out(ng);
  },
  /** Arena horn: two detuned saws through a warm filter. */
  horn(v) {
    const t = now(); const g = ctx!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.03);
    g.gain.setValueAtTime(0.22 * v, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    const lp = ctx!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 3;
    [196, 197.5, 246.9, 247.8].forEach((f) => osc('sawtooth', f, t, 1.2).connect(lp));
    lp.connect(g); out(g);
  },
  /** Crowd swell: many voices of band-limited noise breathing up and down. */
  cheer(v) {
    const t = now(); const g = ctx!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    [520, 900, 1400, 2300].forEach((f, i) => {
      const n = noise(t, 2.7); const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * (0.95 + Math.random() * 0.1); bp.Q.value = 1.4;
      const lfo = osc('sine', 5 + i * 1.7, t, 2.7); const lg = ctx!.createGain(); lg.gain.value = 0.25; const vg = ctx!.createGain(); vg.gain.value = 0.6;
      lfo.connect(lg).connect(vg.gain); n.connect(bp).connect(vg).connect(g);
    });
    out(g);
  },
  /** Crowd groan after a miss: a falling, darker swell. */
  groan(v) {
    const t = now(); const n = noise(t, 1.4); const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(260, t + 1.2);
    const g = ctx!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35 * v, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    n.connect(bp).connect(g); out(g);
  },
  /** Floodlight relay: a heavy electrical clunk with a buzz. */
  clunk(v, p) {
    const t = now(); const P = pan(p);
    const o = osc('square', 62, t, 0.2); const lp = ctx!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    const g = ctx!.createGain(); env(g, t, 0.002, 0.5 * v, 0.16); o.connect(lp).connect(g).connect(P);
    const b = osc('sawtooth', 100, t, 0.5); const bg = ctx!.createGain(); env(bg, t + 0.01, 0.01, 0.04 * v, 0.4); const bl = ctx!.createBiquadFilter(); bl.type = 'bandpass'; bl.frequency.value = 900;
    b.connect(bl).connect(bg).connect(P); out(P);
  },
  /** Tension riser before an entrance. */
  riser(v) {
    const t = now(); const n = noise(t, 2.2); const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4;
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(5000, t + 2);
    const g = ctx!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * v, t + 1.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
    const o = osc('sawtooth', 55, t, 2.1); o.frequency.exponentialRampToValueAtTime(220, t + 2); const og = ctx!.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.08 * v, t + 1.9); og.gain.exponentialRampToValueAtTime(0.0001, t + 2.05);
    const ol = ctx!.createBiquadFilter(); ol.type = 'lowpass'; ol.frequency.value = 900;
    n.connect(bp).connect(g); o.connect(ol).connect(og); out(g); out(og);
  },
  /** Rubber stamp on paper. */
  stamp(v, p) {
    const t = now(); const P = pan(p);
    const o = osc('sine', 90, t, 0.15); o.frequency.exponentialRampToValueAtTime(40, t + 0.1); const g = ctx!.createGain(); env(g, t, 0.001, 0.6 * v, 0.12);
    const n = noise(t, 0.08); const lp = ctx!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; const ng = ctx!.createGain(); env(ng, t, 0.001, 0.4 * v, 0.07);
    o.connect(g).connect(P); n.connect(lp).connect(ng).connect(P); out(P, false);
  },
};

/** Crowd bed: pink-ish noise through a few formant bands with slow movement. */
function startCrowd() {
  if (!ctx || crowdGain) return;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0.0001;
  const t = now();
  [[380, 0.9], [760, 0.7], [1250, 0.5], [2600, 0.18]].forEach(([f, a], i) => {
    const s = ctx!.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(t, i * 0.3);
    const bp = ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 0.8;
    const vg = ctx!.createGain(); vg.gain.value = a;
    const lfo = ctx!.createOscillator(); lfo.frequency.value = 0.07 + i * 0.05; const lg = ctx!.createGain(); lg.gain.value = a * 0.45; lfo.connect(lg).connect(vg.gain); lfo.start(t);
    s.connect(bp).connect(vg).connect(crowdGain!);
  });
  crowdGain.connect(fx);
  crowdGain.gain.exponentialRampToValueAtTime(crowdLevel, t + 2.5);
}

export const sound = {
  get enabled() { return enabled; },
  play(name: Name, volume = 1, panX = 0) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    try { voices[name](volume, Math.max(-1, Math.min(1, panX))); } catch {}
  },
  /** Crowd bed level, 0..1 (night mode and the game push it up). */
  crowd(level: number) {
    crowdLevel = Math.max(0.0001, level * 0.14);
    if (crowdGain && ctx) crowdGain.gain.setTargetAtTime(crowdLevel, now(), 0.8);
  },
  set(on: boolean) {
    enabled = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
    if (on) {
      const c = boot(); if (!c) return;
      c.resume().then(() => { master.gain.setTargetAtTime(0.9, now(), 0.15); startCrowd(); voices.swish(0.6, 0); });
    } else if (ctx) {
      master.gain.setTargetAtTime(0.0001, now(), 0.12);
    }
    listeners.forEach((fn) => fn(on));
  },
  toggle() { this.set(!enabled); },
  onChange(fn: (on: boolean) => void) { listeners.add(fn); return () => listeners.delete(fn); },
  /** A remembered "on" can only start after a user gesture (autoplay rules). */
  armResume() {
    if (!enabled) return;
    const go = () => { if (!enabled) return; const c = boot(); c?.resume().then(() => { master.gain.setTargetAtTime(0.9, now(), 0.2); startCrowd(); }); };
    addEventListener('pointerdown', go, { once: true });
    addEventListener('keydown', go, { once: true });
  },
};
