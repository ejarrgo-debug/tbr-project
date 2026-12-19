import { AnimatePresence, motion } from 'motion/react';
import { Crown, Plus, Snowflake, Sun, Swords, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { emirates, player } from '../data/mock';
import type { Court, Run } from '../data/types';
import { useCourts, useRuns } from '../lib/data';
import { RealCourtMap } from '../components/CourtMap';
import type { Emirate } from '../data/types';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, PageHead, Sheet } from '../components/ui';

// Stylized UAE silhouette (not survey-accurate): coast west→east, Musandam notch, east coast, inland border.
const UAE = 'M8,214 L30,196 L70,186 L112,172 L150,158 L176,148 L198,140 L222,128 L246,116 L262,104 L276,92 L290,80 L304,66 L318,50 L328,34 L338,22 L346,30 L344,46 L352,58 L360,74 L366,92 L368,112 L364,132 L360,150 L346,162 L330,172 L318,186 L310,204 L296,214 L280,226 L262,246 L240,272 L214,290 L186,290 L150,270 L110,252 L70,240 L36,232 Z';
const LABELS: [string, number, number][] = [['ABU DHABI', 150, 182], ['DUBAI', 236, 92], ['SHARJAH', 300, 104], ['RAK', 312, 30], ['FUJAIRAH', 352, 138], ['AL AIN', 300, 222], ['AJMAN', 266, 70], ['UAQ', 282, 56]];

export default function Runs() {
  const [emirate, setEmirate] = useState<Emirate | 'All'>('All');
  const [sel, setSel] = useState<string | null>('c1');
  const [host, setHost] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const { joinedRuns, joinRun, toast, sendChallenge } = useApp();
  const nav = useNavigate();
  const { courts: allCourts, source } = useCourts();
  const allRuns = useRuns();
  const court = (id?: string) => allCourts.find((x) => x.id === id);
  const courts = allCourts.filter((c) => emirate === 'All' || c.emirate === emirate);
  const c = court(sel ?? undefined);
  const king = player(c?.kingId);
  const runs = allRuns.filter((r) => emirate === 'All' || court(r.courtId)?.emirate === emirate).sort((a, b) => a.startsInMin - b.startsInMin);

  return (
    <div className="page">
      <PageHead kicker="Live court map" title="Every court." accent="Every crown." sub="Find a run, see who holds each court, and take it from them. Kings are decided by verified 1v1s on that court." right={<button className="btn btn-blade btn-sm" onClick={() => setHost(true)}><Plus size={16} aria-hidden="true" />Host</button>} />

      <div className="chips" style={{ marginTop: 14 }}>
        {(['All', ...emirates] as const).map((e) => <button key={e} className={`chip${emirate === e ? ' on' : ''}`} onClick={() => setEmirate(e)} aria-pressed={emirate === e}>{e}</button>)}
      </div>

      <div className="grid lg-split" style={{ gap: 16, marginTop: 14 }}>
        {!mapFailed ? (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}><RealCourtMap courts={courts} selected={sel} onSelect={setSel} onFail={() => setMapFailed(true)} /></div>
        ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative', background: 'radial-gradient(80% 80% at 70% 30%, rgba(227,24,44,.12), transparent 60%), #08080b' }}>
          <svg viewBox="0 0 400 300" width="100%" role="group" aria-label="Map of courts across the UAE">
            <defs>
              <pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="rgba(233,233,238,.04)" /></pattern>
              <linearGradient id="land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#23232c" /><stop offset="1" stopColor="#16161c" /></linearGradient>
            </defs>
            <rect width="400" height="300" fill="url(#grid)" />
            <motion.path d={UAE} fill="url(#land)" stroke="rgba(233,233,238,.5)" strokeWidth="1.2" style={{ filter: "drop-shadow(0 0 12px rgba(227,24,44,.25))" }} initial={{ pathLength: 0, fillOpacity: 0 }} animate={{ pathLength: 1, fillOpacity: 1 }} transition={{ duration: 1.6, ease: 'easeInOut' }} />
            {LABELS.map(([l, x, y]) => <text key={l} x={x} y={y} fontSize="7" fill="rgba(154,155,165,.7)" fontFamily="JetBrains Mono" letterSpacing="1.2" textAnchor="middle">{l}</text>)}
            {courts.map((ct, i) => {
              const on = sel === ct.id;
              const mine = ct.kingId === 'p0';
              return (
                <motion.g key={ct.id} role="button" tabIndex={0} aria-label={`${ct.name}, ${ct.area}${ct.liveRun ? ', run live now' : ''}`} aria-pressed={on}
                  onClick={() => setSel(ct.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSel(ct.id)} style={{ cursor: 'pointer', outline: 'none' }}
                  initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 + i * 0.05, type: 'spring' }}>
                  {ct.liveRun && <circle cx={ct.x} cy={ct.y} r="5" fill="none" stroke="#ff3b4b" strokeWidth="1.5"><animate attributeName="r" from="5" to="16" dur="1.8s" repeatCount="indefinite" /><animate attributeName="opacity" from="1" to="0" dur="1.8s" repeatCount="indefinite" /></circle>}
                  <circle cx={ct.x} cy={ct.y} r="14" fill="transparent" />
                  <circle cx={ct.x} cy={ct.y} r={on ? 7 : 5.5} fill={mine ? '#e8c46a' : ct.liveRun ? '#ff3b4b' : '#e9e9ee'} stroke="#050507" strokeWidth="1.5" />
                  {on && <circle cx={ct.x} cy={ct.y} r="10" fill="none" stroke="#fff" strokeWidth="1" strokeDasharray="2 2" />}
                </motion.g>
              );
            })}
          </svg>
          <div className="row wrap-row mono" style={{ position: 'absolute', left: 12, bottom: 10, gap: 12, fontSize: '.6rem', color: 'var(--steel)' }}>
            <span className="row" style={{ gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ff3b4b' }} />Run live</span>
            <span className="row" style={{ gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#e8c46a' }} />Your court</span>
            <span className="row" style={{ gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#e9e9ee' }} />Court</span>
          </div>
        </div>
        )}

        <AnimatePresence mode="wait">
          {c && (
            <motion.div key={c.id} className="card notch" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.3 }}>
              <div className="row between"><span className="tag">{c.indoor ? <><Snowflake size={12} aria-hidden="true" />Indoor</> : <><Sun size={12} aria-hidden="true" />Outdoor</>}</span>{c.liveRun && <span className="row mono blade-c" style={{ gap: 6 }}><span className="live-dot" />{c.hoopers} hooping now</span>}</div>
              <h2 className="display h2" style={{ marginTop: 12 }}>{c.name}</h2>
              <div className="muted">{c.area}, {c.emirate} · {c.surface}</div>
              {king && (
                <div className="card" style={{ marginTop: 16, background: 'linear-gradient(120deg, rgba(232,196,106,.12), var(--pitch-2))', borderColor: 'rgba(232,196,106,.3)' }}>
                  <div className="row">
                    <motion.div initial={{ rotate: -30, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', delay: 0.2 }}><Crown size={26} color="#e8c46a" aria-hidden="true" /></motion.div>
                    <Link to={`/passport/${king.id}`} className="grow row" style={{ flex: 1, gap: 10 }}><Avatar name={king.name} size={40} /><div><div style={{ fontWeight: 700 }}>{king.id === 'p0' ? 'You hold this court' : king.name}</div><div className="mono muted">{king.rating1v1} · {c.defenses} defenses</div></div></Link>
                  </div>
                  {king.id !== 'p0' && <button className="btn btn-blade btn-sm btn-block" style={{ marginTop: 12 }} onClick={() => { sendChallenge({ fromId: 'p0', toId: king.id, courtId: c.id, when: 'Tomorrow 20:00', mode: '1v1', firstTo: 11, message: 'Crown’s coming home.' }); toast(`Challenged ${king.name.split(' ')[0]} for the crown`); nav('/play'); }}><Swords size={15} aria-hidden="true" />Challenge for the crown</button>}
                  {king.id === 'p0' && <p className="muted" style={{ fontSize: '.8rem', marginTop: 10 }}>Defend it: any challenge here is for your crown.</p>}
                </div>
              )}
              <div className="mono muted" style={{ margin: '16px 0 6px' }}>Runs here</div>
              {allRuns.filter((r) => r.courtId === c.id).map((r) => <RunRow key={r.id} r={r} c={c} joined={joinedRuns.includes(r.id)} onJoin={() => { joinRun(r.id); toast('You’re in. Host has been notified.'); }} />)}
              {allRuns.filter((r) => r.courtId === c.id).length === 0 && <p className="muted" style={{ fontSize: '.85rem' }}>No runs scheduled. <button className="blade-c" style={{ fontWeight: 600 }} onClick={() => setHost(true)}>Host one</button></p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <section className="section">
        <div className="row between" style={{ marginBottom: 12 }}><h2 className="display h3">All runs</h2>{source === 'demo' ? <DemoFlag /> : <span className="tag win">Live</span>}</div>
        <div className="card">{runs.length === 0 && <p className="muted" style={{ padding: 12 }}>No runs scheduled yet. Tap <strong>Host</strong> to start the first one at any court.</p>}{runs.map((r) => <RunRow key={r.id} r={r} c={court(r.courtId)} showCourt joined={joinedRuns.includes(r.id)} onJoin={() => { joinRun(r.id); toast('You’re in. Host has been notified.'); }} />)}</div>
      </section>

      <Sheet open={host} onClose={() => setHost(false)} label="Host a run">
        <HostForm courts={allCourts} onDone={() => { setHost(false); toast('Run posted. Hoopers nearby were notified.'); }} />
      </Sheet>
    </div>
  );
}

function RunRow({ r, c, joined, onJoin, showCourt }: { r: Run; c?: Court; joined: boolean; onJoin: () => void; showCourt?: boolean }) {
  if (!c) return null;
  const filled = r.filled + (joined ? 1 : 0);
  const full = filled >= r.spots;
  return (
    <div className="list-row">
      <div style={{ width: 54, textAlign: 'center' }}><div className="display" style={{ fontSize: '1.05rem' }}>{r.format.split(' ')[0]}</div><div className="mono muted" style={{ fontSize: '.58rem' }}>{r.level}</div></div>
      <div className="grow">
        <div className="ellipsis" style={{ fontWeight: 600 }}>{showCourt ? c.name : r.when}</div>
        <div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{showCourt ? `${r.when} · ` : ''}Host {r.host.split(' ')[0]} · <Users size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> {filled}/{r.spots}{r.fee ? ` · AED ${r.fee}` : ' · Free'}</div>
      </div>
      <motion.button whileTap={{ scale: 0.94 }} className={`btn btn-sm ${joined ? 'btn-chrome' : 'btn-blade'}`} disabled={!joined && full} onClick={onJoin} aria-label={joined ? `Joined run at ${c.name}` : `Join run at ${c.name}`}>{joined ? 'In' : full ? 'Full' : 'Join'}</motion.button>
    </div>
  );
}

function HostForm({ courts, onDone }: { courts: Court[]; onDone: () => void }) {
  const [fmt, setFmt] = useState('5v5');
  const [lvl, setLvl] = useState('Open');
  return (
    <div>
      <div className="mono kicker">Host a run</div>
      <h2 className="display h2" style={{ margin: '10px 0 16px' }}>Set the court</h2>
      <div className="col" style={{ gap: 12 }}>
        <div className="field"><label htmlFor="hc">Court</label><select id="hc" className="input">{courts.map((c) => <option key={c.id}>{c.name} · {c.area}</option>)}</select></div>
        <div className="field"><label htmlFor="ht">Start</label><input id="ht" className="input" type="datetime-local" defaultValue="2026-12-19T21:00" /></div>
        <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Format</span><div className="chips">{['3v3', '4v4', '5v5', '1v1 ladder'].map((f) => <button key={f} className={`chip${fmt === f ? ' on' : ''}`} aria-pressed={fmt === f} onClick={() => setFmt(f)}>{f}</button>)}</div></div>
        <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Level</span><div className="chips">{['Open', '1200+', '1400+', 'U16', 'U18', 'Women'].map((f) => <button key={f} className={`chip${lvl === f ? ' on' : ''}`} aria-pressed={lvl === f} onClick={() => setLvl(f)}>{f}</button>)}</div></div>
        <div className="field"><label htmlFor="hs">Spots</label><input id="hs" className="input" type="number" defaultValue={15} min={2} max={30} /></div>
      </div>
      <button className="btn btn-blade btn-block" style={{ marginTop: 18 }} onClick={onDone}><span className="shine" />Post run</button>
    </div>
  );
}
