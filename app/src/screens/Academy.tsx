import { motion } from 'motion/react';
import { Check, ClipboardCheck, FileText, Send, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ACADEMIES, PLAYERS, player } from '../data/mock';
import { academyIdentity } from '../data/social';
import { useApp } from '../lib/store';
import { Avatar, CountUp, DemoFlag, PageHead, Rise, Seg, Stagger } from '../components/ui';

export default function AcademyDash() {
  const ac = ACADEMIES[0];
  const { toast, trials, confirmTrial, pushNotification } = useApp();
  const myTrials = trials.filter((t) => t.academyId === academyIdentity);
  const [group, setGroup] = useState<'all' | 'U14' | 'U16' | 'U18'>('all');
  const [mode, setMode] = useState<'roster' | 'checkin'>('roster');
  const roster = useMemo(() => PLAYERS.filter((p) => p.academyId === 'a1' || p.id === 'p0').map((p, i) => ({ p, attend: 70 + ((i * 13) % 30), paid: i % 5 !== 3, group: p.age <= 14 ? 'U14' : p.age <= 16 ? 'U16' : 'U18', trend: p.history[11] - p.history[8] })), []);
  const rows = roster.filter((r) => group === 'all' || r.group === group);
  const [present, setPresent] = useState<Record<string, boolean>>({});
  const unpaid = roster.filter((r) => !r.paid).length;

  return (
    <div className="page">
      <PageHead kicker={`Academy dashboard · ${ac.name}`} title="Run the" accent="academy." sub="Roster, attendance, payments and evaluations in one place. Parents get proof every month; you get the retention." right={<DemoFlag />} />
      <Stagger className="grid g2 g4 section">
        {[['Players', ac.players, ''], ['Avg improvement', ac.avgImprovement, '%'], ['Attendance', 91, '%'], ['Monthly revenue', 156, 'k AED']].map(([k, v, s]) => (
          <Rise key={k as string}><div className="card stat"><div className="v chrome-text"><CountUp to={v as number} decimals={k === 'Avg improvement' ? 1 : 0} suffix={s as string} /></div><div className="mono muted k">{k}</div></div></Rise>
        ))}
      </Stagger>

      <div className="grid md-g2 g3 section" style={{ gap: 12 }}>
        <button className="card hover row" onClick={() => toast('Reports sent to every parent')}><FileText size={20} color="#ff3b4b" aria-hidden="true" /><span style={{ textAlign: 'left' }}><strong>Send monthly reports</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>Auto-built from Passports</span></span></button>
        <button className="card hover row" onClick={() => toast(`Payment reminders sent to ${unpaid} families`)}><Send size={20} color="#ff3b4b" aria-hidden="true" /><span style={{ textAlign: 'left' }}><strong>Chase {unpaid} unpaid</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>Gentle reminder with pay link</span></span></button>
        <Link to="/radar" className="card hover row"><UserPlus size={20} color="#ff3b4b" aria-hidden="true" /><span><strong>Recruit</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>Search verified players</span></span></Link>
      </div>

      <section className="section card">
        <div className="row between wrap-row"><h2 className="display h3">Trial requests</h2><Link to="/studio" className="btn btn-ghost btn-sm">Get more: post & promote</Link></div>
        <p className="muted" style={{ fontSize: '.85rem', margin: '4px 0 8px' }}>From players who found you in the Scene or on your profile. Each one comes with a verified Passport.</p>
        {myTrials.length === 0 ? <p className="muted">No requests yet.</p> : myTrials.map((t) => { const p = player(t.playerId); return p ? (
          <div key={t.id} className="list-row"><Link to={`/passport/${p.id}`} className="row grow" style={{ gap: 10, minWidth: 0 }}><Avatar name={p.name} size={40} /><span style={{ minWidth: 0 }}><strong className="ellipsis" style={{ display: 'block' }}>{p.name} <span className="muted tnum">· {p.rating1v1}</span></strong><span className="muted ellipsis" style={{ display: 'block', fontSize: '.78rem' }}>{p.position} · {p.age} · {t.session} · {t.sent}</span></span></Link>
            {t.status === 'confirmed' ? <span className="tag win">Confirmed</span> : <button className="btn btn-blade btn-sm" onClick={() => { confirmTrial(t.id); pushNotification({ kind: 'social', text: `${ac.name} confirmed your trial: ${t.session}`, to: `/academies/${ac.id}` }); toast(`Trial confirmed for ${p.name.split(' ')[0]}`); }}>Confirm</button>}</div>) : null; })}
      </section>

      <section className="section">
        <div className="row between wrap-row" style={{ gap: 10, marginBottom: 12 }}>
          <Seg value={mode} onChange={setMode} label="View" options={[{ v: 'roster', l: 'Roster' }, { v: 'checkin', l: 'Tonight’s check-in' }]} />
          <Seg value={group} onChange={setGroup} label="Age group" options={[{ v: 'all', l: 'All' }, { v: 'U14', l: 'U14' }, { v: 'U16', l: 'U16' }, { v: 'U18', l: 'U18' }]} />
        </div>
        <div className="card">
          {mode === 'roster' ? rows.map(({ p, attend, paid, group: g, trend }) => (
            <Link key={p.id} to={`/passport/${p.id}`} className="list-row">
              <Avatar name={p.name} size={40} />
              <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{p.name}</div><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{g} · {p.position} · {p.rating1v1} <span className={trend >= 0 ? 'win-c' : 'blade-c'}>{trend >= 0 ? '+' : ''}{trend}</span></div></div>
              <div style={{ width: 90 }} className="hide-sm"><div className="mono muted" style={{ fontSize: '.6rem' }}>Attend {attend}%</div><div className="bar-track" style={{ marginTop: 4 }}><div className="bar-fill" style={{ width: `${attend}%`, background: attend < 80 ? 'var(--blade)' : undefined }} /></div></div>
              <span className={`tag ${paid ? 'win' : 'blade'}`}>{paid ? 'Paid' : 'Due'}</span>
            </Link>
          )) : rows.map(({ p }) => {
            const on = present[p.id];
            return (
              <div key={p.id} className="list-row">
                <Avatar name={p.name} size={40} />
                <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{p.name}</div><div className="mono muted">{on === undefined ? 'Not marked' : on ? 'Present' : 'Absent'}</div></div>
                <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" style={{ background: on === true ? 'var(--win)' : 'var(--pitch-3)', color: on === true ? '#04140b' : undefined }} aria-label={`Mark ${p.name} present`} aria-pressed={on === true} onClick={() => setPresent((x) => ({ ...x, [p.id]: true }))}><Check size={18} aria-hidden="true" /></motion.button>
                <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" style={{ background: on === false ? 'var(--blade)' : 'var(--pitch-3)' }} aria-label={`Mark ${p.name} absent`} aria-pressed={on === false} onClick={() => setPresent((x) => ({ ...x, [p.id]: false }))}><X size={18} aria-hidden="true" /></motion.button>
              </div>
            );
          })}
        </div>
        {mode === 'checkin' && <button className="btn btn-blade" style={{ marginTop: 12 }} onClick={() => toast(`Attendance saved: ${Object.values(present).filter(Boolean).length} present`)}><ClipboardCheck size={16} aria-hidden="true" />Save attendance</button>}
      </section>

      <section className="section card">
        <h2 className="display h3">Proof of value</h2>
        <p className="muted" style={{ fontSize: '.88rem', margin: '6px 0 14px' }}>Average 1v1 rating of your players over 12 months, against the UAE average.</p>
        <svg viewBox="0 0 320 110" width="100%" role="img" aria-label="Academy average rating rose from 1310 to 1462 while UAE average rose from 1290 to 1335">
          <motion.path d="M0,90 C60,84 100,70 160,58 S260,30 320,18" fill="none" stroke="#ff3b4b" strokeWidth="3" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.4 }} />
          <motion.path d="M0,94 C80,90 160,86 240,80 S300,76 320,74" fill="none" stroke="#9a9ba5" strokeWidth="2" strokeDasharray="5 5" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.2 }} />
          <text x="316" y="12" textAnchor="end" fontSize="10" fill="#ff3b4b" fontFamily="JetBrains Mono">{ac.name.split(' ')[0].toUpperCase()} 1462</text>
          <text x="316" y="68" textAnchor="end" fontSize="10" fill="#9a9ba5" fontFamily="JetBrains Mono">UAE AVG 1335</text>
        </svg>
      </section>
    </div>
  );
}
