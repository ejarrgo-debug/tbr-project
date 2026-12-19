import { LOGO } from '../lib/assets';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Role } from '../data/types';
import { ROLES } from './Shell';
import { ease } from './ui';

/** First launch: floodlights snap on, the blade cuts, the crown lands, then you pick who you are. */
export function Intro({ onDone }: { onDone: (r: Role) => void }) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<'lights' | 'pick'>(reduce ? 'pick' : 'lights');
  const [role, setRole] = useState<Role>('player');
  useEffect(() => { if (stage === 'lights') { const t = setTimeout(() => setStage('pick'), 2600); return () => clearTimeout(t); } }, [stage]);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 400, background: 'var(--void)', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
      {/* floodlight cones */}
      {[18, 82].map((x, i) => (
        <motion.div key={x} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1] }} transition={{ duration: 0.9, delay: 0.2 + i * 0.25, times: [0, 0.2, 0.35, 1] }}
          style={{ position: 'absolute', top: -80, left: `${x}%`, width: 520, height: '120%', translate: '-50% 0', background: 'conic-gradient(from 180deg at 50% 0%, transparent 160deg, rgba(233,233,238,.16) 180deg, transparent 200deg)', filter: 'blur(8px)', transform: `rotate(${i ? -14 : 14}deg)`, transformOrigin: '50% 0' }} />
      ))}
      {/* the blade */}
      <motion.div aria-hidden="true" initial={{ x: '-130%' }} animate={{ x: '130%' }} transition={{ duration: 0.8, delay: 0.9, ease: [0.76, 0, 0.24, 1] }}
        style={{ position: 'absolute', width: '160%', height: 120, background: 'linear-gradient(90deg, transparent, var(--blade) 30%, var(--blade-hot) 50%, var(--blade) 70%, transparent)', rotate: '-17deg', boxShadow: '0 0 80px var(--blade)' }} />

      <AnimatePresence mode="wait">
        {stage === 'lights' ? (
          <motion.div key="logo" style={{ textAlign: 'center', padding: 24 }} exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }} transition={{ duration: 0.5 }}>
            <motion.img src={LOGO} alt="TBR" style={{ width: 'min(70vw, 360px)', margin: '0 auto' }}
              initial={{ opacity: 0, scale: 1.4, filter: 'blur(14px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ duration: 0.9, delay: 1.25, ease }} />
            <motion.p className="display wide" style={{ fontSize: 'clamp(.9rem, 3vw, 1.2rem)', marginTop: 22, letterSpacing: '.08em' }}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8 }}>
              Prove your game. <span className="blade-c">Build your legacy.</span>
            </motion.p>
          </motion.div>
        ) : (
          <motion.div key="pick" style={{ width: 'min(560px, 100%)', padding: '24px 20px', maxHeight: '100dvh', overflowY: 'auto' }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
            <img src={LOGO} alt="TBR" style={{ height: 40, width: 'auto', marginBottom: 22 }} />
            <div className="mono kicker">The operating system for UAE basketball</div>
            <h1 className="display h1" style={{ margin: '12px 0 8px' }}>Who's <span className="serif blade-c">stepping in?</span></h1>
            <p className="muted" style={{ marginBottom: 20 }}>One verified record for every player, and everyone in the game plugged into it. You can switch any time.</p>
            <motion.div className="grid g2" initial="h" animate="s" variants={{ h: {}, s: { transition: { staggerChildren: 0.05 } } }}>
              {ROLES.map((r) => (
                <motion.button key={r.id} variants={{ h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0 } }} whileTap={{ scale: 0.97 }}
                  onClick={() => setRole(r.id)} aria-pressed={role === r.id} className="card hover"
                  style={{ textAlign: 'left', borderColor: role === r.id ? 'var(--blade)' : undefined, background: role === r.id ? 'linear-gradient(160deg, rgba(227,24,44,.18), var(--pitch) 60%)' : undefined, minHeight: 112 }}>
                  <r.Icon size={22} aria-hidden="true" color={role === r.id ? '#ff3b4b' : undefined} />
                  <div style={{ fontWeight: 700, marginTop: 10 }}>{r.label}</div>
                  <div className="muted" style={{ fontSize: '.78rem', lineHeight: 1.35, marginTop: 2 }}>{r.blurb}</div>
                </motion.button>
              ))}
            </motion.div>
            <button className="btn btn-blade btn-block" style={{ marginTop: 20 }} onClick={() => onDone(role)}>
              <span className="shine" />Enter the arena <ArrowRight size={18} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Route change: the blade sweeps across the screen. Quick, never blocks input. */
export function BladeWipe({ k }: { k: string }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <AnimatePresence>
      <motion.div key={k} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 250, pointerEvents: 'none', overflow: 'hidden' }} initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div initial={{ x: '-180%' }} animate={{ x: '280%' }} transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          style={{ position: 'absolute', top: '-30%', left: 0, width: '60%', height: '160%', rotate: '-17deg', background: 'linear-gradient(90deg, transparent, rgba(227,24,44,.0) 10%, rgba(227,24,44,.9) 48%, #ff3b4b 50%, rgba(227,24,44,.9) 52%, transparent 90%)', filter: 'blur(1px)' }} />
      </motion.div>
    </AnimatePresence>
  );
}
