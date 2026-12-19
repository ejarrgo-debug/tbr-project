import { AnimatePresence, motion } from 'motion/react';
import { Camera, CircleDot, Flag, Pause, Play as PlayIcon, ScanLine, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ME, court, player, PLAYERS } from '../data/mock';
import { demoReferee, isLive, type VisionEvent } from '../lib/integrations';
import { delta } from '../lib/rating';
import { useApp } from '../lib/store';
import { Avatar, CountUp, Integration } from '../components/ui';

type Feed = VisionEvent & { id: number; label: string };

export default function Match() {
  const { id } = useParams();
  const { challenges, myRating, recordGame, respond, toast } = useApp();
  const ch = challenges.find((c) => c.id === id);
  const opp = player(ch ? (ch.fromId === 'p0' ? ch.toId : ch.fromId) : undefined) ?? PLAYERS[7];
  const c = court(ch?.courtId) ?? court('c1')!;
  const firstTo = ch?.firstTo ?? 11;
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [running, setRunning] = useState(false);
  const [feed, setFeed] = useState<Feed[]>([]);
  const [pos, setPos] = useState({ a: { x: 0.4, y: 0.55 }, b: { x: 0.55, y: 0.45 }, ball: { x: 0.45, y: 0.5 } });
  const [shot, setShot] = useState<{ id: number; x: number; y: number; make: boolean } | null>(null);
  const [done, setDone] = useState<null | { won: boolean; d: number }>(null);
  const [cam, setCam] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ref = useRef(demoReferee(0.56));
  const nav = useNavigate();
  const scoreRef = useRef(score);
  scoreRef.current = score;

  // wandering tracking boxes
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setPos((p) => {
      const j = (v: number, s = 0.06) => Math.max(0.12, Math.min(0.88, v + (Math.random() - 0.5) * s));
      const a = { x: j(p.a.x), y: j(p.a.y) }, b = { x: j(b0(p.b.x, a.x + 0.16)), y: j(b0(p.b.y, a.y - 0.08)) };
      return { a, b, ball: { x: a.x + 0.03, y: a.y - 0.02 } };
    }), 280);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    const r = ref.current;
    const off = r.onEvent((e) => {
      if (scoreRef.current[0] >= firstTo || scoreRef.current[1] >= firstTo) return;
      const label = e.kind === 'make' ? `${e.points === 2 ? 'Deep two-pointer' : 'Bucket'} +${e.points}` : e.kind === 'miss' ? 'Miss · rebound tracked' : e.kind === 'foul' ? 'Foul called · ball stays' : 'Out of bounds · check';
      setFeed((f) => [{ ...e, id: Date.now() + Math.random(), label }, ...f].slice(0, 30));
      if (e.kind === 'make' || e.kind === 'miss') setShot({ id: Date.now(), x: e.x, y: e.y, make: e.kind === 'make' });
      if (e.kind === 'make') setScore((s) => { const n: [number, number] = [...s]; n[e.player] = Math.min(firstTo, n[e.player] + (e.points ?? 1)); return n; });
    });
    return () => { off(); r.stop(); };
  }, [firstTo]);

  useEffect(() => {
    if (done || (score[0] < firstTo && score[1] < firstTo)) return;
    ref.current.stop(); setRunning(false);
    const won = score[0] >= firstTo;
    const d = delta(myRating, opp.rating1v1, won, ME.games, Math.abs(score[0] - score[1]));
    const t = setTimeout(() => setDone({ won, d }), 700);
    return () => clearTimeout(t);
  }, [score, firstTo, done, myRating, opp.rating1v1]);

  useEffect(() => { if (videoRef.current && cam) videoRef.current.srcObject = cam; }, [cam]);
  useEffect(() => () => cam?.getTracks().forEach((t) => t.stop()), [cam]);

  const toggle = () => { if (running) { ref.current.stop(); setRunning(false); } else { ref.current.start(cam); setRunning(true); } };
  const useCamera = async () => {
    try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); setCam(s); toast('Camera on. Demo tracking overlays your feed.'); }
    catch { toast('Camera unavailable here. Using the simulated court.'); }
  };
  const confirm = () => {
    if (!done) return;
    recordGame({ id: `live${Date.now()}`, date: 'Today', mode: '1v1', opponent: opp.name, opponentId: opp.id, court: c.name, score, won: done.won, delta: done.d, verifiedBy: 'AI referee', stats: { pts: score[0], fg: `${score[0]}/${score[0] + feed.filter((f) => f.kind === 'miss' && f.player === 0).length}`, threes: '0/0' } });
    if (ch) respond(ch.id, true);
    toast(`Result confirmed. ${done.d >= 0 ? '+' : ''}${done.d} rating`);
    nav('/reel/latest');
  };

  return (
    <div className="page" style={{ paddingTop: 16 }}>
      <div className="row between wrap-row">
        <div className="row"><span className="live-dot" /><span className="mono blade-c">{running ? 'AI referee live' : done ? 'Final' : 'Ready'}</span><span className="mono muted">· {c.name}</span></div>
        <span className="mono muted">Game to {firstTo}</span>
      </div>

      {/* Scoreboard */}
      <div className="card notch" style={{ marginTop: 12, padding: '16px 18px' }}>
        <div className="row between">
          <div className="row"><Avatar name={ME.name} size={44} ring /><div><div style={{ fontWeight: 700 }}>You</div><div className="mono muted">{myRating}</div></div></div>
          <div className="row" style={{ gap: 14 }}>
            {[0, 1].map((i) => (
              <AnimatePresence key={i} mode="popLayout">
                <motion.span key={score[i]} className="display chrome-text tnum" style={{ fontSize: '3.2rem', minWidth: 56, textAlign: 'center' }} initial={{ y: -30, opacity: 0, scale: 1.4 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 30, opacity: 0 }}>{score[i]}</motion.span>
              </AnimatePresence>
            )).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, <span key="sep" className="display muted" style={{ fontSize: '2rem' }}>:</span>, el] : [el]), [])}
          </div>
          <div className="row" style={{ flexDirection: 'row-reverse' }}><Avatar name={opp.name} size={44} /><div style={{ textAlign: 'right' }}><div style={{ fontWeight: 700 }}>{opp.name.split(' ')[0]}</div><div className="mono muted">{opp.rating1v1}</div></div></div>
        </div>
      </div>

      <div className="grid lg-split" style={{ gap: 16, marginTop: 16 }}>
        {/* Camera / tracking view */}
        <div style={{ position: 'relative', aspectRatio: '16/10', borderRadius: 6, overflow: 'hidden', background: '#0a0a0d', border: '1px solid var(--rule-2)' }}>
          {cam ? <video ref={videoRef} autoPlay playsInline muted style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(.6) contrast(1.1)' }} /> : (
            <svg viewBox="0 0 400 250" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
              <defs><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#15151b" /><stop offset="1" stopColor="#24161a" /></linearGradient></defs>
              <polygon points="40,250 360,250 300,40 100,40" fill="url(#floor)" />
              <g stroke="rgba(233,233,238,.35)" strokeWidth="1.5" fill="none">
                <polygon points="40,250 360,250 300,40 100,40" />
                <polygon points="160,40 240,40 252,140 148,140" />
                <path d="M 120 40 Q 200 220 280 40" />
                <ellipse cx="200" cy="140" rx="52" ry="18" />
              </g>
              <rect x="185" y="22" width="30" height="3" fill="#e9e9ee" /><circle cx="200" cy="32" r="7" fill="none" stroke="#ff3b4b" strokeWidth="2" />
            </svg>
          )}
          {/* scan line */}
          {running && <motion.div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, height: 2, background: 'linear-gradient(90deg, transparent, rgba(255,59,75,.9), transparent)', boxShadow: '0 0 20px #ff3b4b' }} animate={{ top: ['0%', '100%'] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }} />}
          {/* tracking boxes */}
          {(['a', 'b'] as const).map((k) => (
            <motion.div key={k} aria-hidden="true" animate={{ left: `${pos[k].x * 100}%`, top: `${pos[k].y * 100}%` }} transition={{ type: 'spring', stiffness: 60, damping: 14 }}
              style={{ position: 'absolute', width: '13%', height: '34%', translate: '-50% -50%', border: `1.5px solid ${k === 'a' ? '#ff3b4b' : '#e9e9ee'}`, borderRadius: 2 }}>
              <span className="mono" style={{ position: 'absolute', top: -18, left: -1, fontSize: '.55rem', padding: '1px 4px', background: k === 'a' ? '#e3182c' : '#e9e9ee', color: k === 'a' ? '#fff' : '#0d0d10', whiteSpace: 'nowrap' }}>{k === 'a' ? 'YOU' : opp.name.split(' ')[0].toUpperCase()} · {(0.9 + Math.random() * 0.09).toFixed(2)}</span>
            </motion.div>
          ))}
          <motion.div aria-hidden="true" animate={{ left: `${pos.ball.x * 100}%`, top: `${pos.ball.y * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 12 }} style={{ position: 'absolute', width: 12, height: 12, translate: '-50% -50%', borderRadius: '50%', background: '#ff7a2f', boxShadow: '0 0 0 3px rgba(255,122,47,.3)' }} />
          {/* shot arc */}
          <AnimatePresence>
            {shot && (
              <motion.div key={shot.id} aria-hidden="true" initial={{ left: `${shot.x * 100}%`, top: `${shot.y * 100}%`, scale: 1, opacity: 1 }} animate={{ left: '50%', top: ['40%', '6%', '13%'], scale: 0.7, opacity: [1, 1, 0] }} transition={{ duration: 0.9, ease: 'easeOut' }}
                style={{ position: 'absolute', width: 14, height: 14, translate: '-50% -50%', borderRadius: '50%', background: shot.make ? '#39d98a' : '#ff3b4b' }} />
            )}
          </AnimatePresence>
          <div className="row mono" style={{ position: 'absolute', left: 10, bottom: 10, gap: 8, fontSize: '.6rem', color: '#c4c5cc' }}><ScanLine size={12} aria-hidden="true" />{cam ? 'CAMERA' : 'SIMULATED'} · 30FPS · POSE+BALL</div>
          {!running && !done && score[0] + score[1] === 0 && (
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(5,5,7,.55)' }}>
              <div className="col" style={{ alignItems: 'center', gap: 10, padding: 16, textAlign: 'center' }}>
                <button className="btn btn-blade" onClick={toggle}><span className="shine" /><PlayIcon size={18} aria-hidden="true" />Start game</button>
                <button className="btn btn-ghost btn-sm" onClick={useCamera}><Camera size={15} aria-hidden="true" />Use my camera</button>
              </div>
            </div>
          )}
        </div>

        {/* Event feed */}
        <div className="card" style={{ maxHeight: 420, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="row between" style={{ marginBottom: 8 }}>
            <strong>Referee log</strong>
            {(running || score[0] + score[1] > 0) && !done && <button className="btn btn-ghost btn-sm" onClick={toggle}>{running ? <><Pause size={14} aria-hidden="true" />Pause</> : <><PlayIcon size={14} aria-hidden="true" />Resume</>}</button>}
          </div>
          <ul style={{ overflowY: 'auto', flex: 1 }} aria-live="polite">
            <AnimatePresence initial={false}>
              {feed.map((f) => (
                <motion.li key={f.id} className="list-row" style={{ minHeight: 48, padding: '8px 2px' }} initial={{ opacity: 0, x: 20, height: 0 }} animate={{ opacity: 1, x: 0, height: 'auto' }}>
                  <CircleDot size={14} color={f.kind === 'make' ? '#39d98a' : f.kind === 'miss' ? '#9a9ba5' : '#e8c46a'} aria-hidden="true" />
                  <div className="grow" style={{ fontSize: '.85rem' }}><strong>{f.player === 0 ? 'You' : opp.name.split(' ')[0]}</strong> · {f.label}</div>
                  <span className="mono muted">{Math.round(f.confidence * 100)}%</span>
                </motion.li>
              ))}
            </AnimatePresence>
            {feed.length === 0 && <li className="empty" style={{ fontSize: '.85rem' }}>Every make, miss and foul shows up here with the model’s confidence.</li>}
          </ul>
        </div>
      </div>
      {!isLive.vision && <div style={{ marginTop: 12 }}><Integration>Demo referee: events are simulated. The real model plugs in at <code>src/lib/integrations.ts</code> (VisionReferee).</Integration></div>}

      {/* Verdict */}
      <AnimatePresence>
        {done && (
          <motion.div style={{ position: 'fixed', inset: 0, zIndex: 220, display: 'grid', placeItems: 'center', background: 'rgba(5,5,7,.88)', backdropFilter: 'blur(8px)', padding: 20 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div aria-hidden="true" initial={{ x: '-120%' }} animate={{ x: '120%' }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }} style={{ position: 'absolute', width: '160%', height: 140, background: done.won ? 'var(--blade)' : 'var(--steel-2)', rotate: '-17deg' }} />
            <motion.div role="dialog" aria-label="Final result" style={{ position: 'relative', textAlign: 'center', maxWidth: 420 }} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 16 }}>
              <Trophy size={40} color={done.won ? '#e8c46a' : '#9a9ba5'} style={{ margin: '0 auto' }} aria-hidden="true" />
              <div className="mono muted" style={{ marginTop: 12 }}>The verdict</div>
              <h2 className="display" style={{ fontSize: 'clamp(3.4rem, 14vw, 6rem)', margin: '6px 0' }}>{done.won ? <span className="chrome-text">Proven.</span> : <span className="blade-c">Not today.</span>}</h2>
              <div className="display tnum" style={{ fontSize: '2.2rem' }}>{score[0]} – {score[1]}</div>
              <div className="row" style={{ justifyContent: 'center', gap: 22, margin: '18px 0' }}>
                <div><div className="display chrome-text" style={{ fontSize: '2.4rem' }}><CountUp from={myRating} to={myRating + done.d} duration={1.4} /></div><div className="mono muted">New rating</div></div>
                <div><div className={`display ${done.d >= 0 ? 'win-c' : 'blade-c'}`} style={{ fontSize: '2.4rem' }}>{done.d >= 0 ? '+' : ''}{done.d}</div><div className="mono muted">Change</div></div>
              </div>
              <p className="muted" style={{ fontSize: '.85rem', marginBottom: 16 }}>{opp.name.split(' ')[0]} gets a confirm request. Once both confirm, it’s on both Passports for good.</p>
              <div className="col" style={{ gap: 10 }}>
                <button className="btn btn-blade btn-block" onClick={confirm}><span className="shine" />Confirm & build my reel</button>
                <Link to="/play" className="btn btn-ghost btn-block"><Flag size={16} aria-hidden="true" />Dispute result</Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function b0(v: number, target: number) { return v + (target - v) * 0.25 + (Math.random() - 0.5) * 0.04; }
