import { motion } from 'motion/react';
import { CalendarDays, Check, Clock, MapPin, Wallet } from 'lucide-react';
import { useState } from 'react';
import { PLAYERS } from '../data/mock';
import type { Skills } from '../data/types';
import { useApp } from '../lib/store';
import { Avatar, CountUp, DemoFlag, PageHead, Radar, Rise, Seg, Stagger } from '../components/ui';

const TODAY = [
  { time: '16:00', who: PLAYERS[3], what: 'Ball handling · 1:1', where: 'Northside Arena', paid: true },
  { time: '17:30', who: PLAYERS[11], what: 'Shooting form · 1:1', where: 'Marina Rooftop', paid: true },
  { time: '19:00', who: PLAYERS[19], what: 'Small group (4) · Finishing', where: 'Northside Arena', paid: false },
];
const WEEK = [1200, 1650, 900, 2100, 2850, 3400, 2200];

export default function CoachHQ({ evaluate = false }: { evaluate?: boolean }) {
  const [tab, setTab] = useState<'schedule' | 'evaluate'>(evaluate ? 'evaluate' : 'schedule');
  return (
    <div className="page">
      <PageHead kicker="Coach HQ" title="Your" accent="business." sub="Schedule, earnings and evaluations. Every evaluation you submit lands on the player’s Passport and in the parent’s monthly report." right={<DemoFlag />} />
      <div style={{ marginTop: 14 }}><Seg value={tab} onChange={setTab} label="Coach HQ" options={[{ v: 'schedule', l: 'Schedule & earnings' }, { v: 'evaluate', l: 'Evaluate a player' }]} /></div>
      {tab === 'schedule' ? <Schedule /> : <Evaluate />}
    </div>
  );
}

function Schedule() {
  const max = Math.max(...WEEK);
  return (
    <div className="grid lg-split section" style={{ gap: 16 }}>
      <div className="card">
        <div className="card-title"><strong className="row" style={{ gap: 8 }}><CalendarDays size={18} aria-hidden="true" />Today</strong><span className="mono muted">3 sessions</span></div>
        <Stagger>
          {TODAY.map((s) => (
            <Rise key={s.time}>
              <div className="list-row">
                <div style={{ width: 56 }}><div className="display" style={{ fontSize: '1.2rem' }}>{s.time}</div></div>
                <Avatar name={s.who.name} size={40} />
                <div className="grow"><div style={{ fontWeight: 600 }} className="ellipsis">{s.who.name}</div><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{s.what} · <MapPin size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" />{s.where}</div></div>
                <span className={`tag ${s.paid ? 'win' : 'gold'}`}>{s.paid ? 'Paid' : 'Pending'}</span>
              </div>
            </Rise>
          ))}
        </Stagger>
      </div>
      <div className="card">
        <div className="card-title"><strong className="row" style={{ gap: 8 }}><Wallet size={18} aria-hidden="true" />This week</strong><span className="mono muted">Payout Sun</span></div>
        <div className="display chrome-text" style={{ fontSize: '3rem' }}><CountUp to={WEEK.reduce((a, b) => a + b, 0)} prefix="AED " /></div>
        <div className="row" style={{ alignItems: 'flex-end', gap: 8, height: 130, marginTop: 16 }} role="img" aria-label={`Daily earnings: ${WEEK.join(', ')} AED`}>
          {WEEK.map((v, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center' }}>
              <motion.div style={{ height: (v / max) * 100, background: i === 4 ? 'var(--blade)' : 'var(--pitch-3)', clipPath: 'polygon(20% 0,100% 0,80% 100%,0 100%)', transformOrigin: 'bottom' }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.06, duration: 0.6 }} />
              <div className="mono muted" style={{ marginTop: 6, fontSize: '.6rem' }}>{'MTWTFSS'[i]}</div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: '.8rem', marginTop: 12 }}><Clock size={12} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> Funds release 24h after each session unless the parent flags it.</p>
      </div>
    </div>
  );
}

const KEYS: (keyof Skills)[] = ['scoring', 'handles', 'shooting', 'defense', 'athleticism', 'iq'];
function Evaluate() {
  const [pid, setPid] = useState(PLAYERS[3].id);
  const p = PLAYERS.find((x) => x.id === pid)!;
  const [scores, setScores] = useState<Skills>({ ...p.skills });
  const [note, setNote] = useState('');
  const [focus, setFocus] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const toast = useApp((s) => s.toast);
  const FOCUS = ['Weak hand', 'Closeouts', 'Shot prep', 'Footwork', 'Conditioning', 'Decision speed', 'Rebounding'];
  return (
    <div className="grid lg-split section" style={{ gap: 16 }}>
      <div className="card col" style={{ gap: 14 }}>
        <div className="field"><label htmlFor="ep">Player</label><select id="ep" className="input" value={pid} onChange={(e) => { setPid(e.target.value); const np = PLAYERS.find((x) => x.id === e.target.value)!; setScores({ ...np.skills }); setSent(false); }}>{PLAYERS.slice(1, 20).map((x) => <option key={x.id} value={x.id}>{x.name} · {x.age} · {x.position}</option>)}</select></div>
        {KEYS.map((k) => (
          <div key={k} className="field">
            <div className="row between"><label htmlFor={`s-${k}`} style={{ textTransform: 'capitalize' }}>{k === 'iq' ? 'Basketball IQ' : k}</label><span className="tnum" style={{ fontWeight: 700 }}>{scores[k]} <span className={scores[k] >= p.skills[k] ? 'win-c' : 'blade-c'} style={{ fontSize: '.75rem' }}>{scores[k] - p.skills[k] >= 0 ? '+' : ''}{scores[k] - p.skills[k]}</span></span></div>
            <input id={`s-${k}`} type="range" min={30} max={99} value={scores[k]} onChange={(e) => setScores({ ...scores, [k]: Number(e.target.value) })} />
          </div>
        ))}
        <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Focus areas</span><div className="row wrap-row" style={{ gap: 6 }}>{FOCUS.map((f) => <button key={f} className={`chip${focus.includes(f) ? ' on' : ''}`} aria-pressed={focus.includes(f)} onClick={() => setFocus((x) => (x.includes(f) ? x.filter((y) => y !== f) : [...x, f]))}>{f}</button>)}</div></div>
        <div className="field"><label htmlFor="en">Notes for player and parent</label><textarea id="en" className="input" rows={3} style={{ padding: 12, minHeight: 90 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What improved, what’s next" /></div>
        <button className="btn btn-blade" onClick={() => { setSent(true); toast(`Evaluation added to ${p.name.split(' ')[0]}’s Passport`); }} disabled={sent}><span className="shine" />{sent ? <><Check size={16} aria-hidden="true" />Submitted</> : 'Submit to Passport'}</button>
      </div>
      <div className="card" style={{ display: 'grid', placeItems: 'center', alignContent: 'start', gap: 10 }}>
        <div className="mono muted">Live preview · dashed = last evaluation</div>
        <Radar skills={scores} compare={p.skills} size={300} />
        <div className="row" style={{ gap: 10 }}><Avatar name={p.name} size={36} /><div><strong>{p.name}</strong><div className="mono muted">{p.rating1v1} · {p.emirate}</div></div></div>
      </div>
    </div>
  );
}
