import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, CheckCircle2, Flag, Landmark, Search, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ACADEMIES, EVENTS, PLAYERS, emirates, player } from '../data/mock';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, PageHead, Seg } from '../components/ui';

export default function Federation() {
  const { registrations, decide, toast } = useApp();
  const [tab, setTab] = useState<'reg' | 'elig' | 'data' | 'sanction'>('reg');
  return (
    <div className="page">
      <PageHead kicker="Federation console · proposal" title="Govern on" accent="real data." sub="How a national federation could run registration, eligibility, sanctioning and talent planning on verified Passports. Concept preview: no federation has endorsed or adopted TBR." right={<DemoFlag />} />
      <div style={{ marginTop: 14, overflowX: 'auto' }}><Seg value={tab} onChange={setTab} label="Console" options={[{ v: 'reg', l: 'Registrations' }, { v: 'elig', l: 'Eligibility' }, { v: 'data', l: 'National data' }, { v: 'sanction', l: 'Sanctioning' }]} /></div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="section">
          {tab === 'reg' && (
            <div className="col" style={{ gap: 10 }}>
              {registrations.map((r) => {
                const p = player(r.playerId)!;
                const allOk = Object.values(r.checks).every(Boolean);
                return (
                  <motion.div key={r.id} layout className="card" style={{ borderColor: r.status === 'approved' ? 'rgba(57,217,138,.4)' : r.status === 'flagged' ? 'rgba(227,24,44,.5)' : undefined }}>
                    <div className="row between wrap-row" style={{ gap: 10 }}>
                      <Link to={`/passport/${p.id}`} className="row"><Avatar name={p.name} size={42} /><div><strong>{p.name}</strong><div className="muted" style={{ fontSize: '.78rem' }}>{p.age} · born {p.born} · {r.club} · {r.submitted}</div></div></Link>
                      {r.status === 'pending' ? (
                        <div className="row">
                          <button className="btn btn-blade btn-sm" disabled={!allOk} onClick={() => { decide(r.id, 'approved'); toast(`${p.name.split(' ')[0]} registered for 2026/27`); }}><Check size={15} aria-hidden="true" />Approve</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => { decide(r.id, 'flagged'); toast('Flagged for review'); }}><Flag size={15} aria-hidden="true" />Flag</button>
                        </div>
                      ) : <span className={`tag ${r.status === 'approved' ? 'win' : 'blade'}`}>{r.status}</span>}
                    </div>
                    <div className="row wrap-row" style={{ gap: 6, marginTop: 12 }}>
                      {([['id', 'Identity'], ['age', 'Age proof'], ['transfer', 'Transfer clearance'], ['medical', 'Medical']] as const).map(([k, l]) => (
                        <span key={k} className={`tag ${r.checks[k] ? 'win' : 'gold'}`}>{r.checks[k] ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}{l}</span>
                      ))}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
          {tab === 'elig' && <Eligibility />}
          {tab === 'data' && <NationalData />}
          {tab === 'sanction' && (
            <div className="card">
              {EVENTS.map((e, i) => (
                <div key={e.id} className="list-row">
                  <Landmark size={18} className="muted" aria-hidden="true" />
                  <div className="grow"><div style={{ fontWeight: 600 }}>{e.name}</div><div className="muted" style={{ fontSize: '.78rem' }}>{e.kind} · {e.city} · {e.date} · {e.ageGroup}</div></div>
                  {i % 3 === 0 ? <span className="tag win">Sanctioned</span> : <button className="btn btn-ghost btn-sm" onClick={() => toast(`${e.name} sanction request approved (demo)`)}>Review</button>}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Eligibility() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'U14' | 'U16' | 'U18'>('U16');
  const hits = q ? PLAYERS.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const limit = Number(cat.slice(1));
  return (
    <div className="card col" style={{ gap: 14 }}>
      <div className="row wrap-row" style={{ gap: 10 }}>
        <div className="search" style={{ flex: 1, minWidth: 220 }}><Search size={18} aria-hidden="true" /><input className="input" placeholder="Player name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search player" /></div>
        <Seg value={cat} onChange={setCat} label="Category" options={[{ v: 'U14', l: 'U14' }, { v: 'U16', l: 'U16' }, { v: 'U18', l: 'U18' }]} />
      </div>
      {hits.map((p) => {
        const ageOk = p.age < limit;
        const reg = p.verifications.includes('registered');
        const ok = ageOk && reg;
        return (
          <motion.div key={p.id} className="list-row" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {ok ? <CheckCircle2 size={22} color="#39d98a" aria-hidden="true" /> : <XCircle size={22} color="#ff3b4b" aria-hidden="true" />}
            <div className="grow"><strong>{p.name}</strong><div className="muted" style={{ fontSize: '.78rem' }}>Born {p.born} · {ageOk ? `Within ${cat}` : `Over age for ${cat}`} · {reg ? 'Registered' : 'Not registered this season'}</div></div>
            <span className={`tag ${ok ? 'win' : 'blade'}`}>{ok ? 'Eligible' : 'Not eligible'}</span>
          </motion.div>
        );
      })}
      {!q && <p className="muted">Type a name. Age comes from the ID-verified birth year, so there’s no arguing on game day.</p>}
    </div>
  );
}

function NationalData() {
  const ages = ['U12', 'U14', 'U16', 'U18', 'Open'];
  const bucket = (a: number) => (a <= 12 ? 0 : a <= 14 ? 1 : a <= 16 ? 2 : a <= 18 ? 3 : 4);
  const grid = emirates.map((e) => ages.map((_, i) => PLAYERS.filter((p) => p.emirate === e && bucket(p.age) === i && p.rating1v1 >= 1400).length));
  const max = Math.max(1, ...grid.flat());
  return (
    <div className="grid lg-split" style={{ gap: 16 }}>
      <div className="card" style={{ overflowX: 'auto' }}>
        <strong>Elite-track players (1400+) by emirate and age</strong>
        <table style={{ width: '100%', minWidth: 420, borderCollapse: 'separate', borderSpacing: 4, marginTop: 12 }}>
          <thead><tr><th />{ages.map((a) => <th key={a} className="mono muted" style={{ fontWeight: 500 }}>{a}</th>)}</tr></thead>
          <tbody>{emirates.map((e, r) => (
            <tr key={e}><td style={{ fontSize: '.8rem', whiteSpace: 'nowrap', paddingRight: 8 }}>{e}</td>{grid[r].map((n, c) => (
              <td key={c}><motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: (r * 5 + c) * 0.015 }} title={`${n} players`}
                style={{ height: 38, borderRadius: 3, display: 'grid', placeItems: 'center', fontSize: '.8rem', fontWeight: 700, background: n ? `rgba(227,24,44,${0.15 + (n / max) * 0.75})` : 'var(--pitch-2)', color: n ? '#fff' : 'var(--steel-2)' }}>{n}</motion.div></td>
            ))}</tr>
          ))}</tbody>
        </table>
        <p className="muted" style={{ fontSize: '.78rem', marginTop: 10 }}>Use it to place national-team camps, coaching courses and new courts where the talent actually is.</p>
      </div>
      <div className="card col" style={{ gap: 12 }}>
        <strong>Licensed academies</strong>
        {ACADEMIES.map((a) => <div key={a.id} className="list-row"><div className="grow"><div style={{ fontWeight: 600 }}>{a.name}</div><div className="muted" style={{ fontSize: '.78rem' }}>{a.emirate} · {a.coaches} coaches · {a.players} players</div></div><span className="win-c tnum">+{a.avgImprovement}%</span></div>)}
      </div>
    </div>
  );
}
