import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, BookmarkCheck, GitCompare, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PLAYERS, emirates } from '../data/mock';
import type { Emirate, Position } from '../data/types';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, PageHead, Radar, Sheet, TierTag, Verifications } from '../components/ui';

export default function TalentRadar() {
  const { shortlist, toggleShortlist, toast } = useApp();
  const [maxAge, setMaxAge] = useState(18);
  const [minRating, setMinRating] = useState(1200);
  const [pos, setPos] = useState<Position | 'Any'>('Any');
  const [em, setEm] = useState<Emirate | 'UAE'>('UAE');
  const [rising, setRising] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [showCmp, setShowCmp] = useState(false);

  const res = useMemo(() => PLAYERS.filter((p) => p.age <= maxAge && p.rating1v1 >= minRating && (pos === 'Any' || p.position === pos) && (em === 'UAE' || p.emirate === em) && (!rising || p.history[11] - p.history[8] > 60) && (!registered || p.verifications.includes('registered')))
    .sort((a, b) => b.rating1v1 - a.rating1v1), [maxAge, minRating, pos, em, rising, registered]);
  const byEm = emirates.map((e) => ({ e, n: res.filter((p) => p.emirate === e).length }));
  const maxN = Math.max(1, ...byEm.map((x) => x.n));
  const cmp = compare.map((id) => PLAYERS.find((p) => p.id === id)!);

  return (
    <div className="page">
      <PageHead kicker="Talent radar" title="Search the" accent="whole country." sub="Every verified player in the UAE, including the ones nobody has filmed. Filter by age, position, rating, emirate and trajectory." right={<DemoFlag />} />
      <div className="grid lg-split section" style={{ gap: 16, gridTemplateColumns: undefined }}>
        <div className="card col" style={{ gap: 16 }}>
          <strong className="row" style={{ gap: 8 }}><SlidersHorizontal size={18} aria-hidden="true" />Filters</strong>
          <div className="field"><div className="row between"><label htmlFor="age">Max age</label><strong className="tnum">{maxAge}</strong></div><input id="age" type="range" min={11} max={24} value={maxAge} onChange={(e) => setMaxAge(+e.target.value)} /></div>
          <div className="field"><div className="row between"><label htmlFor="mr">Min rating</label><strong className="tnum">{minRating}</strong></div><input id="mr" type="range" min={900} max={1900} step={25} value={minRating} onChange={(e) => setMinRating(+e.target.value)} /></div>
          <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Position</span><div className="chips">{(['Any', 'PG', 'SG', 'SF', 'PF', 'C'] as const).map((x) => <button key={x} className={`chip${pos === x ? ' on' : ''}`} aria-pressed={pos === x} onClick={() => setPos(x)}>{x}</button>)}</div></div>
          <div className="field"><label htmlFor="em">Emirate</label><select id="em" className="input" value={em} onChange={(e) => setEm(e.target.value as Emirate | 'UAE')}><option>UAE</option>{emirates.map((e) => <option key={e}>{e}</option>)}</select></div>
          <div className="row wrap-row" style={{ gap: 8 }}>
            <button className={`chip${rising ? ' on' : ''}`} aria-pressed={rising} onClick={() => setRising(!rising)}><TrendingUp size={14} aria-hidden="true" />Rising fast</button>
            <button className={`chip${registered ? ' on' : ''}`} aria-pressed={registered} onClick={() => setRegistered(!registered)}>Registered only</button>
          </div>
          <div className="hr" />
          <div className="mono muted">Where they are</div>
          <div className="col" style={{ gap: 8 }}>
            {byEm.map(({ e, n }) => (
              <div key={e} className="row" style={{ gap: 10, fontSize: '.82rem' }}>
                <span style={{ width: 110 }} className="ellipsis">{e}</span>
                <div className="bar-track" style={{ flex: 1, height: 10 }}><motion.div className="bar-fill blade" animate={{ scaleX: n / maxN }} initial={false} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></div>
                <span className="tnum" style={{ width: 20, textAlign: 'right' }}>{n}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="row between" style={{ marginBottom: 10 }}>
            <strong><motion.span key={res.length} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'inline-block' }}>{res.length}</motion.span> players</strong>
            <button className="btn btn-ghost btn-sm" disabled={compare.length < 2} onClick={() => setShowCmp(true)}><GitCompare size={15} aria-hidden="true" />Compare {compare.length}/2</button>
          </div>
          <motion.ul className="card" layout>
            <AnimatePresence initial={false}>
              {res.slice(0, 30).map((p) => {
                const listed = shortlist.includes(p.id);
                const inCmp = compare.includes(p.id);
                return (
                  <motion.li key={p.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="list-row">
                    <input type="checkbox" aria-label={`Compare ${p.name}`} checked={inCmp} onChange={() => setCompare((c) => (inCmp ? c.filter((x) => x !== p.id) : [...c.slice(-1), p.id]))} style={{ width: 20, height: 20, accentColor: '#e3182c' }} />
                    <Link to={`/passport/${p.id}`} className="grow row" style={{ gap: 10, minWidth: 0 }}>
                      <Avatar name={p.name} size={40} />
                      <div style={{ minWidth: 0 }}><div className="ellipsis" style={{ fontWeight: 600 }}>{p.name}</div><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{p.age} · {p.position} · {p.heightCm}cm · {p.emirate} · <span className="win-c">+{p.history[11] - p.history[8]}</span></div></div>
                    </Link>
                    <div style={{ textAlign: 'right' }}><div className="tnum" style={{ fontWeight: 700 }}>{p.rating1v1}</div><TierTag rating={p.rating1v1} /></div>
                    <button className="icon-btn" aria-label={listed ? `Remove ${p.name} from shortlist` : `Shortlist ${p.name}`} aria-pressed={listed} onClick={() => { toggleShortlist(p.id); toast(listed ? 'Removed from shortlist' : `${p.name.split(' ')[0]} shortlisted`); }}>{listed ? <BookmarkCheck size={18} color="#ff3b4b" aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}</button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {res.length === 0 && <li className="empty">No one matches. Lower the minimum rating or raise the age.</li>}
          </motion.ul>
          {shortlist.length > 0 && <p className="muted" style={{ marginTop: 10, fontSize: '.85rem' }}>Shortlist: {shortlist.length} player{shortlist.length > 1 ? 's' : ''}. Players are notified that a verified scout is interested; contact goes through their academy or parent.</p>}
        </div>
      </div>

      <Sheet open={showCmp && cmp.length === 2} onClose={() => setShowCmp(false)} label="Compare players">
        {cmp.length === 2 && (
          <div>
            <div className="mono kicker">Head to head</div>
            <div className="row between" style={{ margin: '14px 0' }}>
              {cmp.map((p, i) => <div key={p.id} style={{ textAlign: i ? 'right' : 'left' }}><div style={{ fontWeight: 700, color: i ? '#c4c5cc' : '#ff3b4b' }}>{p.name}</div><div className="mono muted">{p.rating1v1} · {p.age} · {p.position}</div></div>)}
            </div>
            <div style={{ display: 'grid', placeItems: 'center' }}><Radar skills={cmp[0].skills} compare={cmp[1].skills} size={300} /></div>
            <div className="row between wrap-row" style={{ gap: 8, marginTop: 10 }}>{cmp.map((p) => <Verifications key={p.id} list={p.verifications} compact />)}</div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
