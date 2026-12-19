import { AnimatePresence, motion } from 'motion/react';
import { Check, Flame, Target, Timer } from 'lucide-react';
import { useState } from 'react';
import { ME } from '../data/mock';
import type { Skills } from '../data/types';
import { useApp } from '../lib/store';
import { PageHead, SkillBar } from '../components/ui';

const DRILLS: Record<keyof Skills, { name: string; mins: number; detail: string }[]> = {
  defense: [{ name: 'Closeout ladder', mins: 10, detail: 'Sprint, chop, high hand. 5 sets of 6, film the last set.' }, { name: 'Mirror slides', mins: 8, detail: 'Partner leads, you mirror. 30s on, 30s off.' }],
  shooting: [{ name: 'Form 50', mins: 10, detail: '50 one-hand form shots at 2m. Hold the follow-through.' }, { name: 'Catch-and-shoot circuit', mins: 12, detail: '5 spots, 10 shots each. Log makes.' }],
  athleticism: [{ name: 'Pogo + broad jumps', mins: 8, detail: '3x20 pogos, 3x5 broad jumps with full rest.' }],
  scoring: [{ name: 'Finishing package', mins: 10, detail: 'Euro, reverse, floater. 10 each side.' }],
  handles: [{ name: 'Two-ball series', mins: 8, detail: 'Pound, alternate, cross. 45s each.' }],
  iq: [{ name: 'Film: 3 possessions', mins: 10, detail: 'Watch your last game’s turnovers. Write the better read.' }],
};

export default function Train() {
  const toast = useApp((s) => s.toast);
  const weak = (Object.entries(ME.skills) as [keyof Skills, number][]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([k]) => k);
  const plan = weak.flatMap((k) => DRILLS[k].map((d) => ({ ...d, skill: k })));
  const [done, setDone] = useState<string[]>([]);
  const total = plan.reduce((a, d) => a + d.mins, 0);
  const pct = done.length / plan.length;

  return (
    <div className="page">
      <PageHead kicker="Training plan · built from your Passport" title="Today’s" accent="work." sub={`Your three lowest skills right now are ${weak.join(', ')}. This plan targets them. Finish it and your coach sees it.`} />
      <div className="grid lg-split section" style={{ gap: 16 }}>
        <div className="col" style={{ gap: 10 }}>
          {plan.map((d, i) => {
            const on = done.includes(d.name);
            return (
              <motion.button key={d.name} className="card hover row" style={{ textAlign: 'left', alignItems: 'flex-start', borderColor: on ? 'rgba(57,217,138,.45)' : undefined }} aria-pressed={on}
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} whileTap={{ scale: 0.98 }}
                onClick={() => { setDone((x) => (on ? x.filter((y) => y !== d.name) : [...x, d.name])); if (!on && done.length + 1 === plan.length) toast('Session complete. Streak +1'); }}>
                <motion.span animate={{ background: on ? '#39d98a' : 'rgba(0,0,0,0)', borderColor: on ? '#39d98a' : 'rgba(233,233,238,.3)' }} style={{ width: 28, height: 28, borderRadius: '50%', border: '2px solid', display: 'grid', placeItems: 'center', flex: 'none', marginTop: 2 }}>
                  <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Check size={16} color="#04140b" aria-hidden="true" /></motion.span>}</AnimatePresence>
                </motion.span>
                <span style={{ flex: 1 }}>
                  <span className="row between"><strong style={{ textDecoration: on ? 'line-through' : undefined, opacity: on ? 0.6 : 1 }}>{d.name}</strong><span className="mono muted"><Timer size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> {d.mins}m</span></span>
                  <span className="muted" style={{ display: 'block', fontSize: '.85rem', marginTop: 4 }}>{d.detail}</span>
                  <span className="tag blade" style={{ marginTop: 8 }}><Target size={11} aria-hidden="true" />{d.skill}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
        <div className="card" style={{ position: 'sticky', top: 80 }}>
          <div className="row between"><strong>Session</strong><span className="tag blade"><Flame size={12} aria-hidden="true" />{ME.streak} day streak</span></div>
          <div style={{ display: 'grid', placeItems: 'center', margin: '18px 0' }}>
            <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label={`${Math.round(pct * 100)} percent complete`}>
              <circle cx="80" cy="80" r="66" fill="none" stroke="rgba(233,233,238,.08)" strokeWidth="10" />
              <motion.circle cx="80" cy="80" r="66" fill="none" stroke="#ff3b4b" strokeWidth="10" strokeLinecap="round" style={{ rotate: -90, transformOrigin: '80px 80px' }} strokeDasharray={2 * Math.PI * 66} animate={{ strokeDashoffset: 2 * Math.PI * 66 * (1 - pct) }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
              <text x="80" y="86" textAnchor="middle" fill="#e9e9ee" fontSize="30" fontFamily="Anybody Variable" fontStyle="italic" fontWeight="850">{Math.round(pct * 100)}%</text>
            </svg>
          </div>
          <div className="row between muted" style={{ fontSize: '.85rem' }}><span>{done.length}/{plan.length} drills</span><span>{total} min total</span></div>
          <div className="hr" />
          <div className="col" style={{ gap: 14 }}>{weak.map((k) => <SkillBar key={k} label={k} value={ME.skills[k]} />)}</div>
        </div>
      </div>
    </div>
  );
}
