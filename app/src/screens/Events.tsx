import { motion } from 'motion/react';
import { CalendarDays, ChevronLeft, Lock, MapPin, Trophy, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EVENTS, PLAYERS } from '../data/mock';
import type { TBREvent } from '../data/types';
import { checkout } from '../lib/integrations';
import { useApp } from '../lib/store';
import { DemoFlag, PageHead, Rise, Stagger } from '../components/ui';

const STATUS: Record<TBREvent['status'], { l: string; c: string }> = { open: { l: 'Entries open', c: 'win' }, live: { l: 'Live now', c: 'blade' }, closed: { l: 'Closed', c: '' }, soon: { l: 'Coming soon', c: 'gold' } };

export default function Events() {
  const myRating = useApp((s) => s.myRating);
  return (
    <div className="page">
      <PageHead kicker="TBR events" title="Earn your" accent="seat." sub="Your rating qualifies you. Brackets are seeded from verified Passports, and results write straight back to them." right={<DemoFlag />} />
      <Stagger className="grid md-g2 section" >
        {EVENTS.map((e) => {
          const q = myRating >= e.minRating;
          return (
            <Rise key={e.id}>
              <Link to={`/events/${e.id}`} className="card hover notch" style={{ display: 'block', minHeight: 200, background: e.status === 'live' ? 'linear-gradient(140deg, rgba(227,24,44,.3), var(--pitch) 60%)' : undefined }}>
                <div className="row between"><span className={`tag ${STATUS[e.status].c}`}>{e.status === 'live' && <span className="live-dot" />}{STATUS[e.status].l}</span><span className="mono muted">{e.kind}</span></div>
                <h2 className="display h2" style={{ margin: '16px 0 8px' }}>{e.name}</h2>
                <div className="muted row wrap-row" style={{ gap: 12, fontSize: '.85rem' }}><span><CalendarDays size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {e.date}</span><span><MapPin size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {e.city}</span><span><Users size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {e.entrants}/{e.spots}</span></div>
                <div className="row between" style={{ marginTop: 16 }}>
                  <span className="tag">{e.minRating ? `${e.minRating}+ rating` : 'Open entry'} · {e.ageGroup}</span>
                  {e.status === 'open' && <span className={q ? 'win-c' : 'muted'} style={{ fontWeight: 700, fontSize: '.85rem' }}>{q ? 'You qualify' : <><Lock size={12} style={{ display: 'inline' }} aria-hidden="true" /> {e.minRating - myRating} to go</>}</span>}
                </div>
              </Link>
            </Rise>
          );
        })}
      </Stagger>
    </div>
  );
}

function Bracket({ size, live }: { size: number; live: boolean }) {
  const seeds = PLAYERS.slice(1, size + 1).sort((a, b) => b.rating1v1 - a.rating1v1);
  const rounds: (typeof seeds)[] = [];
  let cur = seeds.slice(0, Math.min(size, 16));
  rounds.push(cur);
  while (cur.length > 1) { const next = []; for (let i = 0; i < cur.length; i += 2) next.push(cur[i].rating1v1 + (i * 37) % 120 > cur[i + 1].rating1v1 ? cur[i] : cur[i + 1]); cur = next; rounds.push(cur); }
  const [shown, setShown] = useState(live ? 2 : 1);
  useEffect(() => { if (!live) return; const t = setInterval(() => setShown((s) => (s >= rounds.length ? 2 : s + 1)), 2200); return () => clearInterval(t); }, [live, rounds.length]);
  const names = ['Round of 16', 'Quarters', 'Semis', 'Final', 'Champion'];
  return (
    <div style={{ overflowX: 'auto' }}>
      <div className="row" style={{ alignItems: 'stretch', gap: 14, minWidth: rounds.length * 170 }}>
        {rounds.map((r, ri) => (
          <div key={ri} className="col" style={{ justifyContent: 'space-around', gap: 8, flex: 1, minWidth: 150 }}>
            <div className="mono muted" style={{ textAlign: 'center' }}>{names[ri + (5 - rounds.length)] ?? `Round ${ri + 1}`}</div>
            {r.map((p, i) => (
              <motion.div key={`${ri}-${p.id}`} initial={{ opacity: 0, x: -12 }} animate={{ opacity: ri < shown ? 1 : 0.15, x: 0 }} transition={{ delay: ri < shown ? i * 0.03 : 0 }}
                style={{ padding: '8px 10px', background: ri === rounds.length - 1 ? 'var(--blade)' : 'var(--pitch-2)', border: '1px solid var(--rule)', borderRadius: 3, fontSize: '.8rem', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <span className="ellipsis">{ri < shown ? p.name.split(' ')[0] + ' ' + p.name.split(' ')[1][0] + '.' : 'TBD'}</span>
                <span className="tnum muted" style={{ color: ri === rounds.length - 1 ? '#fff' : undefined }}>{ri < shown ? p.rating1v1 : ''}</span>
              </motion.div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function EventDetail() {
  const { id } = useParams();
  const e = EVENTS.find((x) => x.id === id) ?? EVENTS[0];
  const { myRating, toast, book } = useApp();
  const nav = useNavigate();
  const [entered, setEntered] = useState(false);
  const [busy, setBusy] = useState(false);
  const q = myRating >= e.minRating;
  return (
    <div className="page" style={{ paddingTop: 16 }}>
      <button className="link-more" onClick={() => nav(-1)}><ChevronLeft size={16} aria-hidden="true" />Events</button>
      <motion.section className="hero" style={{ marginTop: 6 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="slash" />
        <div style={{ position: 'relative' }}>
          <span className={`tag ${STATUS[e.status].c}`}>{e.status === 'live' && <span className="live-dot" />}{STATUS[e.status].l}</span>
          <h1 className="display h1" style={{ margin: '14px 0 8px' }}>{e.name}</h1>
          <div className="muted">{e.date} · {e.city} · {e.ageGroup} · {e.minRating ? `${e.minRating}+ to enter` : 'Open entry'}</div>
          {e.prize && <div className="row" style={{ marginTop: 12, gap: 8 }}><Trophy size={16} color="#e8c46a" aria-hidden="true" /><span>{e.prize}</span></div>}
          <div className="row wrap-row" style={{ marginTop: 18 }}>
            {e.status === 'open' && (
              <button className="btn btn-blade" disabled={!q || entered || busy} onClick={async () => { setBusy(true); await checkout({ amountAed: 50, description: e.name, payee: 'tbr', kind: 'event' }); setBusy(false); setEntered(true); book({ kind: 'event', title: e.name, when: e.date, amount: 50 }); toast(`You’re entered: ${e.name}`); }}>
                <span className="shine" />{entered ? 'Entered' : busy ? 'Processing…' : q ? 'Enter · AED 50 (demo)' : `Need ${e.minRating - myRating} more rating`}
              </button>
            )}
            {!q && e.status === 'open' && <Link to="/play" className="btn btn-ghost">Go earn it</Link>}
          </div>
        </div>
      </motion.section>
      {e.bracket && (
        <section className="section card">
          <div className="row between" style={{ marginBottom: 12 }}><h2 className="display h3">Bracket</h2><span className="mono muted">{e.status === 'live' ? 'Updating live' : 'Projected seeding by rating'}</span></div>
          <Bracket size={Math.min(16, e.bracket)} live={e.status === 'live'} />
        </section>
      )}
    </div>
  );
}
