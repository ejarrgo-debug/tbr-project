import { AnimatePresence, motion } from 'motion/react';
import { Camera, Check, ChevronRight, MapPin, Search, Swords, Video, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { COURTS, ME, PLAYERS, court, player } from '../data/mock';
import { stakes } from '../lib/rating';
import { useApp } from '../lib/store';
import { Avatar, PageHead, Seg, Sheet, TierTag } from '../components/ui';

export default function Play() {
  const { challenges, respond, sendChallenge, myRating, toast } = useApp();
  const [q, setQ] = useState('');
  const [band, setBand] = useState<'near' | 'up' | 'all'>('near');
  const [target, setTarget] = useState<string | null>(null);
  const [courtId, setCourtId] = useState('c1');
  const [when, setWhen] = useState('Tonight 21:00');
  const [firstTo, setFirstTo] = useState(11);
  const [msg, setMsg] = useState('');
  const nav = useNavigate();

  const list = useMemo(() => PLAYERS.filter((p) => p.id !== 'p0')
    .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || p.handle.includes(q.toLowerCase()))
    .filter((p) => band === 'all' || (band === 'near' ? Math.abs(p.rating1v1 - myRating) < 120 : p.rating1v1 > myRating))
    .sort((a, b) => Math.abs(a.rating1v1 - myRating) - Math.abs(b.rating1v1 - myRating)).slice(0, 14), [q, band, myRating]);

  const opp = player(target ?? undefined);
  const st = opp ? stakes(myRating, opp.rating1v1, ME.games) : null;
  const incoming = challenges.filter((c) => c.toId === 'p0' && c.status === 'pending');
  const upcoming = challenges.filter((c) => c.status === 'accepted');
  const sent = challenges.filter((c) => c.fromId === 'p0' && c.status === 'pending');

  return (
    <div className="page">
      <PageHead kicker="1v1 · AI-refereed · Rated" title="Call them" accent="out." sub="Pick anyone. See exactly what’s at stake before you send it. A phone on the fence referees the game, so the result goes straight onto both Passports." />

      {(incoming.length > 0 || upcoming.length > 0 || sent.length > 0) && (
        <section className="section grid md-g2" style={{ gap: 12 }}>
          {[...incoming, ...upcoming, ...sent].map((c) => {
            const other = player(c.fromId === 'p0' ? c.toId : c.fromId)!;
            const s = stakes(myRating, other.rating1v1, ME.games);
            const state = c.status === 'accepted' ? 'Locked in' : c.fromId === 'p0' ? 'Waiting for reply' : 'Incoming';
            return (
              <motion.div key={c.id} layout className="card notch" style={{ borderColor: c.status === 'accepted' ? 'rgba(57,217,138,.4)' : c.fromId !== 'p0' ? 'rgba(227,24,44,.5)' : undefined }} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                <div className="row between"><span className={`tag ${c.status === 'accepted' ? 'win' : c.fromId !== 'p0' ? 'blade' : ''}`}>{state}</span><span className="mono muted">{c.when}</span></div>
                <div className="row" style={{ marginTop: 12 }}>
                  <Avatar name={other.name} size={46} />
                  <div className="grow" style={{ flex: 1 }}><div style={{ fontWeight: 700 }}>{other.name}</div><div className="muted" style={{ fontSize: '.8rem' }}>{other.rating1v1} · {court(c.courtId)?.name} · to {c.firstTo}</div></div>
                  <div className="tnum" style={{ textAlign: 'right', fontSize: '.85rem' }}><div className="win-c">+{s.win}</div><div className="blade-c">{s.loss}</div></div>
                </div>
                <div className="row" style={{ marginTop: 12 }}>
                  {c.status === 'accepted' && <button className="btn btn-blade btn-sm" onClick={() => nav(`/match/${c.id}`)}><span className="shine" /><Video size={15} aria-hidden="true" />Start AI referee</button>}
                  {c.status === 'pending' && c.toId === 'p0' && (<>
                    <button className="btn btn-blade btn-sm" onClick={() => { respond(c.id, true); toast('Accepted. See you on the court.'); }}><Check size={15} aria-hidden="true" />Accept</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => respond(c.id, false)}><X size={15} aria-hidden="true" />Decline</button>
                  </>)}
                </div>
              </motion.div>
            );
          })}
        </section>
      )}

      <section className="section">
        <div className="row between wrap-row" style={{ gap: 12, marginBottom: 12 }}>
          <h2 className="display h3">Find an opponent</h2>
          <Seg value={band} onChange={setBand} label="Rating band" options={[{ v: 'near', l: 'Your level' }, { v: 'up', l: 'Punch up' }, { v: 'all', l: 'Everyone' }]} />
        </div>
        <div className="search" style={{ marginBottom: 12 }}><Search size={18} aria-hidden="true" /><input className="input" placeholder="Search name or @handle" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search players" /></div>
        <motion.ul className="card" layout>
          <AnimatePresence initial={false}>
            {list.map((p) => {
              const s = stakes(myRating, p.rating1v1, ME.games);
              return (
                <motion.li key={p.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <button className="list-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setTarget(p.id)}>
                    <Avatar name={p.name} size={42} />
                    <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{p.name}</div><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{p.position} · {p.age} · {p.emirate} · {Math.round(s.odds * 100)}% win odds</div></div>
                    <div style={{ textAlign: 'right' }}><div className="tnum" style={{ fontWeight: 700 }}>{p.rating1v1}</div><TierTag rating={p.rating1v1} /></div>
                    <ChevronRight size={16} className="muted" aria-hidden="true" />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
          {list.length === 0 && <li className="empty">No one in that band. Try “Everyone”.</li>}
        </motion.ul>
      </section>

      <Sheet open={!!opp} onClose={() => setTarget(null)} label="Send challenge">
        {opp && st && (
          <div>
            <div className="mono kicker">New challenge</div>
            <div className="row" style={{ justifyContent: 'space-around', margin: '18px 0' }}>
              <motion.div initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} style={{ textAlign: 'center' }}><Avatar name={ME.name} size={64} ring /><div style={{ fontWeight: 700, marginTop: 8 }}>You</div><div className="mono muted">{myRating}</div></motion.div>
              <motion.div initial={{ scale: 3, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -17 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.15 }} className="display blade-c" style={{ fontSize: '2.4rem' }}>VS</motion.div>
              <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} style={{ textAlign: 'center' }}><Avatar name={opp.name} size={64} /><div style={{ fontWeight: 700, marginTop: 8 }}>{opp.name.split(' ')[0]}</div><div className="mono muted">{opp.rating1v1}</div></motion.div>
            </div>
            <div className="grid g3" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', textAlign: 'center', marginBottom: 16 }}>
              <div className="card"><div className="display win-c" style={{ fontSize: '1.6rem' }}>+{st.win}</div><div className="mono muted">If you win</div></div>
              <div className="card"><div className="display" style={{ fontSize: '1.6rem' }}>{Math.round(st.odds * 100)}%</div><div className="mono muted">Win odds</div></div>
              <div className="card"><div className="display blade-c" style={{ fontSize: '1.6rem' }}>{st.loss}</div><div className="mono muted">If you lose</div></div>
            </div>
            <div className="col" style={{ gap: 12 }}>
              <div className="field"><label htmlFor="court">Court</label><select id="court" className="input" value={courtId} onChange={(e) => setCourtId(e.target.value)}>{COURTS.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.area}</option>)}</select></div>
              <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>When</span><div className="chips">{['Tonight 21:00', 'Tomorrow 20:00', 'Sat 17:00', 'Sun 19:00'].map((w) => <button key={w} className={`chip${when === w ? ' on' : ''}`} onClick={() => setWhen(w)} aria-pressed={when === w}>{w}</button>)}</div></div>
              <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Game to</span><div className="chips">{[7, 11, 15, 21].map((n) => <button key={n} className={`chip${firstTo === n ? ' on' : ''}`} onClick={() => setFirstTo(n)} aria-pressed={firstTo === n}>{n}</button>)}</div></div>
              <div className="field"><label htmlFor="msg">Trash talk (optional)</label><input id="msg" className="input" maxLength={80} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Keep it clean, keep it cold" /></div>
            </div>
            <div className="integration" style={{ marginTop: 14 }}><Camera size={16} aria-hidden="true" /><div>Either player sets a phone on the fence and starts the AI referee. Both must confirm the final score for it to count.</div></div>
            <button className="btn btn-blade btn-block" style={{ marginTop: 16 }} onClick={() => { sendChallenge({ fromId: 'p0', toId: opp.id, courtId, when, mode: '1v1', firstTo, message: msg || undefined }); toast(`Challenge sent to ${opp.name.split(' ')[0]}`); setTarget(null); }}>
              <span className="shine" /><Swords size={18} aria-hidden="true" />Send challenge
            </button>
            <Link to={`/passport/${opp.id}`} className="link-more" style={{ justifyContent: 'center', width: '100%' }}><MapPin size={14} aria-hidden="true" />Scout their Passport first</Link>
          </div>
        )}
      </Sheet>
    </div>
  );
}
