import { LOGO } from '../lib/assets';
import { motion } from 'motion/react';
import { Download, Send } from 'lucide-react';
import { useState } from 'react';
import { ME, academy } from '../data/mock';
import type { Skills } from '../data/types';
import { useApp } from '../lib/store';
import { DemoFlag, PageHead, Seg } from '../components/ui';

const PREV: Skills = { scoring: 74, handles: 80, shooting: 68, defense: 62, athleticism: 75, iq: 77 };
const grade = (v: number) => (v >= 85 ? 'A' : v >= 78 ? 'A-' : v >= 72 ? 'B+' : v >= 66 ? 'B' : v >= 60 ? 'B-' : 'C');

export default function Reports() {
  const { myRating, myHistory, toast, role } = useApp();
  const [month, setMonth] = useState<'dec' | 'nov' | 'oct'>('dec');
  const ac = academy(ME.academyId)!;
  const gain = myRating - myHistory[8];
  return (
    <div className="page">
      <PageHead kicker={role === 'academy' ? 'Parent reports · sent monthly' : 'Monthly progress report'} title="The" accent="report card." sub="What a parent actually wants to know: is my kid improving, where, and what’s next. Generated from verified games, coach evaluations, attendance and tests." right={<DemoFlag />} />
      <div className="row wrap-row between" style={{ marginTop: 14, gap: 10 }}>
        <Seg value={month} onChange={setMonth} label="Month" options={[{ v: 'dec', l: 'December' }, { v: 'nov', l: 'November' }, { v: 'oct', l: 'October' }]} />
        <div className="row">
          <button className="btn btn-ghost btn-sm" onClick={() => window.print()}><Download size={15} aria-hidden="true" />PDF</button>
          {role === 'academy' && <button className="btn btn-blade btn-sm" onClick={() => toast('Reports sent to 184 parents')}><Send size={15} aria-hidden="true" />Send to all parents</button>}
        </div>
      </div>

      <motion.article key={month} className="section" initial={{ opacity: 0, y: 30, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        style={{ background: 'var(--bone)', color: 'var(--ink)', padding: 'clamp(18px, 4vw, 40px)', clipPath: 'var(--notch)', position: 'relative', overflow: 'hidden' }}>
        <div aria-hidden="true" style={{ position: 'absolute', right: -60, top: 40, width: 360, height: 30, background: 'var(--blade)', rotate: '-17deg' }} />
        <header className="row between wrap-row" style={{ position: 'relative', gap: 12 }}>
          <div>
            <div className="mono" style={{ color: '#55524c' }}>TBR progress report · {month === 'dec' ? 'December' : month === 'nov' ? 'November' : 'October'} 2026</div>
            <h2 className="display" style={{ fontSize: 'clamp(2rem, 6vw, 3.4rem)', marginTop: 8 }}>{ME.name}</h2>
            <div style={{ color: '#55524c' }}>{ME.age} · {ME.position} · {ac.name} · {ME.school}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="display" style={{ fontSize: '4rem', lineHeight: 1 }}>A-</div>
            <div className="mono" style={{ color: '#55524c' }}>Overall</div>
          </div>
        </header>

        <div className="grid g2 g4" style={{ marginTop: 24, gap: 12, position: 'relative' }}>
          {[['Rating', `${myRating}`, `+${gain} in 3 mo`], ['Games verified', '11', '8 wins'], ['Attendance', '94%', '17 of 18 sessions'], ['Personal bests', '4', 'of 5 tests']].map(([k, v, s]) => (
            <div key={k} style={{ borderTop: '2px solid var(--ink)', paddingTop: 10 }}>
              <div className="mono" style={{ color: '#55524c' }}>{k}</div>
              <div className="display" style={{ fontSize: '2rem' }}>{v}</div>
              <div style={{ fontSize: '.8rem', color: '#55524c' }}>{s}</div>
            </div>
          ))}
        </div>

        <h3 className="display" style={{ fontSize: '1.3rem', marginTop: 28 }}>Skill grades</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10, fontSize: '.92rem' }}>
          <thead><tr style={{ textAlign: 'left', color: '#55524c' }}><th className="mono" style={{ padding: '8px 0' }}>Skill</th><th className="mono">Last month</th><th className="mono">Now</th><th className="mono">Grade</th><th className="mono" style={{ width: '32%' }}>Progress</th></tr></thead>
          <tbody>
            {(Object.keys(ME.skills) as (keyof Skills)[]).map((k, i) => (
              <tr key={k} style={{ borderTop: '1px solid rgba(13,13,16,.12)' }}>
                <td style={{ padding: '10px 0', textTransform: 'capitalize', fontWeight: 600 }}>{k === 'iq' ? 'Basketball IQ' : k}</td>
                <td className="tnum">{PREV[k]}</td>
                <td className="tnum" style={{ fontWeight: 700 }}>{ME.skills[k]} <span style={{ color: '#167a49', fontSize: '.78rem' }}>+{ME.skills[k] - PREV[k]}</span></td>
                <td className="display" style={{ fontSize: '1.1rem' }}>{grade(ME.skills[k])}</td>
                <td><div style={{ height: 6, background: 'rgba(13,13,16,.1)', borderRadius: 3, overflow: 'hidden' }}><motion.div style={{ height: '100%', background: 'var(--ink)', transformOrigin: 'left' }} initial={{ scaleX: 0 }} animate={{ scaleX: ME.skills[k] / 100 }} transition={{ delay: 0.3 + i * 0.07, duration: 0.8 }} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grid md-g2" style={{ marginTop: 28, gap: 20 }}>
          <div>
            <h3 className="display" style={{ fontSize: '1.3rem' }}>Coach says</h3>
            <p className="serif" style={{ fontSize: '1.35rem', lineHeight: 1.35, marginTop: 8 }}>“{ME.evaluations[0]?.summary}”</p>
            <div className="mono" style={{ color: '#55524c', marginTop: 8 }}>{ME.evaluations[0]?.coach} · Verified</div>
          </div>
          <div>
            <h3 className="display" style={{ fontSize: '1.3rem' }}>Next month’s focus</h3>
            <ol style={{ marginTop: 8, paddingLeft: 18, lineHeight: 1.8 }}>
              <li>Closeout footwork: 3 drills a session, filmed weekly</li>
              <li>Weak-hand finishing: 50 reps a day</li>
              <li>Defense rating target: 64 → 70</li>
            </ol>
          </div>
        </div>
        <footer className="row between wrap-row" style={{ marginTop: 28, paddingTop: 14, borderTop: '1px solid rgba(13,13,16,.15)', fontSize: '.75rem', color: '#55524c', gap: 8 }}>
          <span>Every figure is from AI-tracked games, coach evaluations or academy attendance on the TBR Passport.</span>
          <img src={LOGO} alt="TBR" style={{ height: 22, width: 'auto', filter: 'invert(1) grayscale(1)' }} />
        </footer>
      </motion.article>
    </div>
  );
}
