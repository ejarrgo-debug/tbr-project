import { motion } from 'motion/react';
import { BadgeCheck, ChevronLeft, Clock, Languages, Lock, MapPin, Search, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { COACHES, coach } from '../data/mock';
import { checkout, isLive } from '../lib/integrations';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, Integration, PageHead, Rise, Sheet, Stagger } from '../components/ui';

const SPECS = ['All', 'Shooting', 'Ball handling', 'Big man', 'Strength', 'IQ', 'Defense', 'Youth U10', '1v1 moves'];

export default function Coaches() {
  const [spec, setSpec] = useState('All');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'rating' | 'price'>('rating');
  const list = useMemo(() => COACHES.filter((c) => spec === 'All' || c.specialty.includes(spec)).filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.emirate.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'rating' ? b.rating - a.rating : a.rate - b.rate)), [spec, q, sort]);

  return (
    <div className="page">
      <PageHead kicker="Coach marketplace" title="Verified" accent="coaches." sub="Real certifications, real reviews from real bookings, payment in the app. Coaches get paid on time; parents get a receipt and an evaluation." right={<DemoFlag />} />
      <div className="row wrap-row" style={{ marginTop: 14, gap: 10 }}>
        <div className="search" style={{ flex: 1, minWidth: 220 }}><Search size={18} aria-hidden="true" /><input className="input" placeholder="Name or emirate" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search coaches" /></div>
        <select className="input" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as 'rating' | 'price')} aria-label="Sort"><option value="rating">Top rated</option><option value="price">Lowest price</option></select>
      </div>
      <div className="chips" style={{ marginTop: 10 }}>{SPECS.map((s) => <button key={s} className={`chip${spec === s ? ' on' : ''}`} aria-pressed={spec === s} onClick={() => setSpec(s)}>{s}</button>)}</div>

      <Stagger className="grid md-g2 g3 section" key={spec + sort + q}>
        {list.map((c) => (
          <Rise key={c.id}>
            <Link to={`/coaches/${c.id}`} className="card hover" style={{ display: 'block', height: '100%' }}>
              <div className="row">
                <Avatar name={c.name} size={52} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row" style={{ gap: 6 }}><strong className="ellipsis">{c.name}</strong>{c.verified && <BadgeCheck size={16} color="#39d98a" aria-label="Verified coach" />}</div>
                  <div className="muted" style={{ fontSize: '.8rem' }}><MapPin size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> {c.emirate} · {c.years} yrs</div>
                </div>
              </div>
              <div className="row wrap-row" style={{ gap: 6, marginTop: 12 }}>{c.specialty.map((s) => <span key={s} className="tag">{s}</span>)}</div>
              <div className="row between" style={{ marginTop: 14 }}>
                <span className="row" style={{ gap: 4 }}><Star size={14} fill="#e8c46a" color="#e8c46a" aria-hidden="true" /><strong>{c.rating}</strong><span className="muted" style={{ fontSize: '.8rem' }}>({c.reviews})</span></span>
                <span><strong className="tnum">AED {c.rate}</strong><span className="muted" style={{ fontSize: '.8rem' }}>/hr</span></span>
              </div>
            </Link>
          </Rise>
        ))}
      </Stagger>
      {list.length === 0 && <div className="empty">No coaches match that. Clear a filter.</div>}
    </div>
  );
}

export function CoachProfile() {
  const { id } = useParams();
  const c = coach(id) ?? COACHES[0];
  const nav = useNavigate();
  const { book, toast } = useApp();
  const [slot, setSlot] = useState<string | null>(null);
  const [pay, setPay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState<string | null>(null);

  return (
    <div className="page" style={{ paddingTop: 16 }}>
      <button className="link-more" onClick={() => nav(-1)}><ChevronLeft size={16} aria-hidden="true" />Coaches</button>
      <div className="grid lg-split" style={{ gap: 16, marginTop: 6 }}>
        <motion.div className="hero" style={{ marginTop: 0 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="slash" />
          <div style={{ position: 'relative' }}>
            <div className="row"><Avatar name={c.name} size={76} ring />{c.verified && <span className="tag win"><BadgeCheck size={12} aria-hidden="true" />Verified coach</span>}</div>
            <h1 className="display h1" style={{ marginTop: 14 }}>{c.name.replace('Coach ', '')}</h1>
            <p className="serif" style={{ fontSize: '1.3rem', marginTop: 8, lineHeight: 1.35 }}>“{c.bio}”</p>
            <div className="grid g3" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', marginTop: 18 }}>
              <div className="stat"><div className="v chrome-text">{c.rating}</div><div className="mono muted k">{c.reviews} reviews</div></div>
              <div className="stat"><div className="v chrome-text">{c.clients}</div><div className="mono muted k">Players</div></div>
              <div className="stat"><div className="v chrome-text">{c.responseMins}m</div><div className="mono muted k">Replies in</div></div>
            </div>
            <div className="row wrap-row" style={{ gap: 6, marginTop: 16 }}>
              {c.certs.map((x) => <span key={x} className="tag gold">{x}</span>)}
              <span className="tag"><Languages size={12} aria-hidden="true" />{c.languages.join(', ')}</span>
            </div>
          </div>
        </motion.div>

        <motion.div className="card" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
          <div className="row between"><strong>Book a session</strong><span><strong className="tnum">AED {c.rate}</strong><span className="muted">/hr</span></span></div>
          <div className="mono muted" style={{ margin: '14px 0 8px' }}>Open slots</div>
          <div className="grid g2">
            {c.slots.map((s) => <motion.button key={s} whileTap={{ scale: 0.96 }} className={`chip${slot === s ? ' on' : ''}`} style={{ justifyContent: 'center', minHeight: 48, borderRadius: 4 }} aria-pressed={slot === s} onClick={() => setSlot(s)}><Clock size={14} aria-hidden="true" />{s}</motion.button>)}
          </div>
          {c.slots.length === 0 && <p className="muted">Fully booked this week. Join the waitlist.</p>}
          <button className="btn btn-blade btn-block" style={{ marginTop: 16 }} disabled={!slot} onClick={() => setPay(true)}><span className="shine" />Continue</button>
          <p className="muted row" style={{ fontSize: '.78rem', marginTop: 10, gap: 6 }}><Lock size={12} aria-hidden="true" />Payment is held until the session is marked done.</p>
          <div className="hr" />
          <strong>Recent reviews</strong>
          {['Clear plan from day one. My son’s left hand is finally real.', 'On time, organised, and the evaluation on the Passport was detailed.', 'Pushes hard but knows when to slow down.'].map((r, i) => (
            <div key={i} className="list-row" style={{ alignItems: 'flex-start' }}><Star size={14} fill="#e8c46a" color="#e8c46a" style={{ marginTop: 4 }} aria-hidden="true" /><div className="grow" style={{ fontSize: '.88rem' }}>{r}<div className="mono muted" style={{ marginTop: 4 }}>Verified booking · {['2d', '1w', '3w'][i]} ago</div></div></div>
          ))}
        </motion.div>
      </div>

      <Sheet open={pay} onClose={() => { setPay(false); setPaid(null); }} label="Checkout">
        {paid ? (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ textAlign: 'center', padding: '10px 0' }}>
            <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} style={{ width: 72, height: 72, margin: '0 auto', borderRadius: '50%', background: 'var(--win)', display: 'grid', placeItems: 'center', color: '#04140b' }}><BadgeCheck size={36} aria-hidden="true" /></motion.div>
            <h2 className="display h2" style={{ marginTop: 16 }}>Booked.</h2>
            <p className="muted" style={{ marginTop: 6 }}>{c.name} · {slot}</p>
            <p className="mono muted" style={{ marginTop: 10 }}>Ref {paid}</p>
            <button className="btn btn-ghost btn-block" style={{ marginTop: 18 }} onClick={() => { setPay(false); setPaid(null); }}>Done</button>
          </motion.div>
        ) : (
          <div>
            <div className="mono kicker">Checkout</div>
            <h2 className="display h2" style={{ margin: '10px 0 14px' }}>Confirm session</h2>
            <div className="card">
              <div className="list-row"><span className="grow">{c.name}, 60 min</span><span className="tnum">AED {c.rate}</span></div>
              <div className="list-row"><span className="grow muted">{slot}</span><span /></div>
              <div className="list-row"><span className="grow muted">Platform fee</span><span className="tnum">AED 0</span></div>
              <div className="list-row"><strong className="grow">Total</strong><strong className="tnum">AED {c.rate}</strong></div>
            </div>
            {!isLive.payments && <div style={{ marginTop: 12 }}><Integration>Demo checkout. No card is charged. A licensed UAE payment gateway plugs in at <code>checkout()</code> in src/lib/integrations.ts.</Integration></div>}
            <button className="btn btn-blade btn-block" style={{ marginTop: 16 }} disabled={busy} onClick={async () => {
              setBusy(true);
              const r = await checkout({ amountAed: c.rate, description: `${c.name} ${slot}`, payee: c.id, kind: 'coach' });
              setBusy(false); setPaid(r.reference); book({ kind: 'coach', title: c.name, when: slot!, amount: c.rate }); toast('Session booked');
            }}><span className="shine" />{busy ? 'Processing…' : `Pay AED ${c.rate} (demo)`}</button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
