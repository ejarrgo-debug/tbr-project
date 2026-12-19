import { LOGO } from '../lib/assets';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, Download, Pause, Play, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ME } from '../data/mock';
import { useApp } from '../lib/store';
import { Integration } from '../components/ui';

type Clip = { title: string; sub: string; stat: string; path: string; tag: string };
const CLIPS: Clip[] = [
  { title: 'Hesi', sub: 'Pull-up from the elbow', stat: '3 of 4 from mid', tag: '00:41', path: 'M120,210 C140,170 180,170 190,140 S220,110 200,70' },
  { title: 'Cross', sub: 'Left to right, straight line drive', stat: 'Blew by 4 times', tag: '02:13', path: 'M300,220 C260,200 250,170 230,160 S190,120 200,60' },
  { title: 'Lock', sub: 'Strip at the top, run out', stat: '3 steals', tag: '05:02', path: 'M200,80 C210,120 240,150 260,190 S300,230 320,240' },
  { title: 'Ice', sub: 'Game point, step-back', stat: 'Closed it out', tag: '08:47', path: 'M80,180 C100,160 120,170 130,150 S170,100 200,60' },
];

export default function Reel() {
  const nav = useNavigate();
  const { myRating, myLog, toast } = useApp();
  const last = myLog[0];
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const total = CLIPS.length + 2; // intro + clips + outro
  useEffect(() => { if (!playing) return; const t = setTimeout(() => setI((x) => (x + 1) % total), 2600); return () => clearTimeout(t); }, [i, playing, total]);
  const clip = i > 0 && i <= CLIPS.length ? CLIPS[i - 1] : null;

  return (
    <div className="page" style={{ paddingTop: 16 }}>
      <div className="row between">
        <button className="link-more" onClick={() => nav(-1)}><ChevronLeft size={16} aria-hidden="true" />Back</button>
        <span className="mono muted">Auto reel · generated from referee clips</span>
      </div>
      <div style={{ maxWidth: 420, margin: '10px auto 0' }}>
        <div style={{ position: 'relative', aspectRatio: '9/16', borderRadius: 14, overflow: 'hidden', background: '#060608', border: '1px solid var(--rule-2)', boxShadow: '0 40px 100px rgba(0,0,0,.7)' }}
          onClick={() => setPlaying((p) => !p)} role="region" aria-label="Highlight reel player. Tap to pause or play.">
          {/* progress */}
          <div className="row" style={{ position: 'absolute', top: 10, left: 10, right: 10, gap: 4, zIndex: 5 }}>
            {Array.from({ length: total }).map((_, k) => (
              <div key={k} style={{ flex: 1, height: 3, background: 'rgba(255,255,255,.2)', borderRadius: 2, overflow: 'hidden' }}>
                <motion.div style={{ height: '100%', background: '#fff', transformOrigin: 'left' }} initial={false} animate={{ scaleX: k < i ? 1 : k === i ? (playing ? 1 : 0.5) : 0 }} transition={{ duration: k === i && playing ? 2.6 : 0, ease: 'linear' }} key={`${k}-${i}`} />
              </div>
            ))}
          </div>
          <img src={LOGO} alt="" style={{ position: 'absolute', top: 24, left: 14, height: 22, width: 'auto', zIndex: 5 }} />

          <AnimatePresence mode="wait">
            {i === 0 && (
              <motion.div key="intro" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 24 }} exit={{ opacity: 0, scale: 1.1 }}>
                <motion.div aria-hidden="true" initial={{ x: '-120%' }} animate={{ x: '0%' }} transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }} style={{ position: 'absolute', width: '200%', height: 120, background: 'var(--blade)', rotate: '-17deg', top: '44%' }} />
                <div style={{ position: 'relative' }}>
                  <motion.div className="mono" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>{last?.court ?? 'The Cage'} · {last?.date ?? 'Tonight'}</motion.div>
                  <motion.h2 className="display chrome-text" style={{ fontSize: '3.6rem', margin: '8px 0' }} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: 'spring', stiffness: 180, damping: 14 }}>{ME.name.split(' ')[0]}</motion.h2>
                  <motion.div className="display" style={{ fontSize: '1.4rem' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>vs {last?.opponent.split(' ')[0] ?? 'Malik'}</motion.div>
                </div>
              </motion.div>
            )}
            {clip && (
              <motion.div key={clip.title} style={{ position: 'absolute', inset: 0 }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }}>
                <svg viewBox="0 0 400 300" style={{ position: 'absolute', top: '12%', width: '100%' }} aria-hidden="true">
                  <g stroke="rgba(233,233,238,.2)" fill="none" strokeWidth="1.5"><rect x="40" y="20" width="320" height="260" /><rect x="150" y="20" width="100" height="120" /><path d="M90 20 Q200 260 310 20" /><circle cx="200" cy="46" r="10" stroke="#ff3b4b" /></g>
                  <motion.path d={clip.path} stroke="#ff3b4b" strokeWidth="4" fill="none" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
                  <motion.circle r="7" fill="#ff7a2f" initial={{ offsetDistance: '0%' } as never} animate={{ offsetDistance: '100%' } as never} transition={{ duration: 1.4, ease: 'easeInOut' }} style={{ offsetPath: `path('${clip.path}')` } as never} />
                </svg>
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 22, background: 'linear-gradient(transparent, rgba(0,0,0,.9))' }}>
                  <span className="tag blade">{clip.tag}</span>
                  <motion.h3 className="display" style={{ fontSize: '4.4rem', marginTop: 10 }} initial={{ y: 30, opacity: 0, skewX: -10 }} animate={{ y: 0, opacity: 1, skewX: 0 }} transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 16 }}><span className="chrome-text">{clip.title}</span></motion.h3>
                  <div style={{ fontWeight: 600 }}>{clip.sub}</div>
                  <div className="mono muted" style={{ marginTop: 6 }}>{clip.stat}</div>
                </div>
              </motion.div>
            )}
            {i === total - 1 && (
              <motion.div key="outro" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 24, background: 'radial-gradient(80% 60% at 50% 40%, rgba(227,24,44,.3), transparent)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div>
                  <div className="mono">Final</div>
                  <div className="display" style={{ fontSize: '4rem' }}>{last ? `${last.score[0]}–${last.score[1]}` : '11–7'}</div>
                  <div className="display chrome-text" style={{ fontSize: '2.6rem', marginTop: 8 }}>{myRating}</div>
                  <div className={`display ${(last?.delta ?? 14) >= 0 ? 'win-c' : 'blade-c'}`} style={{ fontSize: '1.4rem' }}>{(last?.delta ?? 14) >= 0 ? '+' : ''}{last?.delta ?? 14} rating</div>
                  <div className="display wide" style={{ marginTop: 24, fontSize: '.8rem', letterSpacing: '.1em' }}>Prove your game.</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div style={{ position: 'absolute', right: 12, bottom: 12, zIndex: 5, width: 36, height: 36, borderRadius: '50%', background: 'rgba(0,0,0,.5)', display: 'grid', placeItems: 'center' }} aria-hidden="true">{playing ? <Pause size={16} /> : <Play size={16} />}</div>
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn btn-blade" style={{ flex: 1 }} onClick={async () => { try { if (navigator.share) await navigator.share({ title: 'My TBR reel', url: location.href }); else { await navigator.clipboard.writeText(location.href); toast('Reel link copied'); } } catch { /* cancelled */ } }}><span className="shine" /><Share2 size={16} aria-hidden="true" />Share</button>
          <button className="btn btn-ghost" onClick={() => toast('Export renders on the server once video is connected')}><Download size={16} aria-hidden="true" />Save</button>
        </div>
        <div style={{ marginTop: 12 }}><Integration>Motion-graphic preview. With the vision service connected, real clips from the referee camera drop into these slots and render as a 9:16 video.</Integration></div>
      </div>
    </div>
  );
}
