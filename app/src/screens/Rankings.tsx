import { AnimatePresence, motion } from 'motion/react';
import { Crown, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PLAYERS, emirates } from '../data/mock';
import type { Emirate } from '../data/types';
import { TIERS } from '../lib/rating';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, PageHead, Seg, TierTag } from '../components/ui';

export default function Rankings() {
  const [mode, setMode] = useState<'1v1' | '5v5'>('1v1');
  const [age, setAge] = useState<'all' | 'u14' | 'u16' | 'u18' | 'open'>('all');
  const [em, setEm] = useState<Emirate | 'UAE'>('UAE');
  const myRating = useApp((s) => s.myRating);

  const rows = useMemo(() => PLAYERS.map((p) => (p.id === 'p0' ? { ...p, rating1v1: myRating } : p))
    .filter((p) => em === 'UAE' || p.emirate === em)
    .filter((p) => age === 'all' || (age === 'open' ? p.age > 18 : p.age <= Number(age.slice(1))))
    .sort((a, b) => (mode === '1v1' ? b.rating1v1 - a.rating1v1 : b.rating5v5 - a.rating5v5)), [mode, age, em, myRating]);
  const top3 = rows.slice(0, 3);
  const r = (p: (typeof rows)[number]) => (mode === '1v1' ? p.rating1v1 : p.rating5v5);

  return (
    <div className="page">
      <PageHead kicker="TBR Rankings" title="The" accent="ladder." sub="Ratings move by opponent strength, like chess. Beat someone better, climb faster. Every game behind these numbers is verified." right={<DemoFlag />} />
      <div className="row wrap-row" style={{ gap: 10, marginTop: 14 }}>
        <Seg value={mode} onChange={setMode} label="Mode" options={[{ v: '1v1', l: '1v1' }, { v: '5v5', l: '5v5' }]} />
        <Seg value={age} onChange={setAge} label="Age group" options={[{ v: 'all', l: 'All' }, { v: 'u14', l: 'U14' }, { v: 'u16', l: 'U16' }, { v: 'u18', l: 'U18' }, { v: 'open', l: 'Open' }]} />
      </div>
      <div className="chips" style={{ marginTop: 10 }}>{(['UAE', ...emirates] as const).map((e) => <button key={e} className={`chip${em === e ? ' on' : ''}`} aria-pressed={em === e} onClick={() => setEm(e)}>{e}</button>)}</div>

      {/* Podium */}
      <div className="grid" style={{ gridTemplateColumns: '1fr 1.15fr 1fr', gap: 10, alignItems: 'end', marginTop: 24 }}>
        {[1, 0, 2].map((i) => {
          const p = top3[i];
          if (!p) return <div key={i} />;
          const h = [150, 120, 100][i];
          return (
            <motion.div key={`${p.id}-${mode}-${age}-${em}`} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: [0.25, 0.1, 0.4][i], type: 'spring', stiffness: 160, damping: 18 }} style={{ textAlign: 'center' }}>
              <Link to={`/passport/${p.id}`} style={{ display: 'block' }}>
                {i === 0 && <Crown size={24} color="#e8c46a" style={{ margin: '0 auto 4px' }} aria-hidden="true" />}
                <div style={{ display: 'grid', placeItems: 'center' }}><Avatar name={p.name} size={i === 0 ? 64 : 52} ring={i === 0} /></div>
                <div className="ellipsis" style={{ fontWeight: 700, marginTop: 8, fontSize: '.9rem' }}>{p.id === 'p0' ? 'You' : p.name.split(' ')[0]}</div>
                <div className="mono muted">{r(p)}</div>
                <div style={{ height: h, marginTop: 8, background: i === 0 ? 'linear-gradient(180deg, var(--blade), var(--blade-deep))' : 'linear-gradient(180deg, var(--pitch-3), var(--pitch))', clipPath: 'polygon(12% 0, 100% 0, 88% 100%, 0 100%)', display: 'grid', placeItems: 'start center', paddingTop: 10 }}>
                  <span className="display" style={{ fontSize: '2.2rem', color: i === 0 ? '#fff' : 'var(--steel)' }}>{i + 1}</span>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <motion.ul className="card section" layout>
        <AnimatePresence initial={false}>
          {rows.slice(3, 40).map((p, i) => {
            const trend = p.history[11] - p.history[9];
            return (
              <motion.li key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <Link to={`/passport/${p.id}`} className="list-row" style={{ background: p.id === 'p0' ? 'rgba(227,24,44,.1)' : undefined, margin: p.id === 'p0' ? '0 -16px' : undefined, padding: p.id === 'p0' ? '12px 20px' : undefined }}>
                  <span className="rank-num">{i + 4}</span>
                  <Avatar name={p.name} size={38} />
                  <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{p.id === 'p0' ? `${p.name} (you)` : p.name}</div><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{p.age} · {p.position} · {p.emirate}</div></div>
                  <span className={trend >= 0 ? 'win-c' : 'blade-c'} style={{ fontSize: '.75rem', display: 'flex', alignItems: 'center', gap: 2 }}>{trend >= 0 ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}{Math.abs(trend)}</span>
                  <div style={{ textAlign: 'right', minWidth: 64 }}><div className="tnum" style={{ fontWeight: 700 }}>{r(p)}</div><TierTag rating={r(p)} /></div>
                </Link>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {rows.length === 0 && <li className="empty">No verified players in this group yet.</li>}
      </motion.ul>

      <section className="section card">
        <h2 className="display h3" style={{ marginBottom: 12 }}>How tiers work</h2>
        <div className="grid g2 g4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
          {TIERS.map((t) => <div key={t.name}><div className="display" style={{ color: t.color, fontSize: '1.2rem' }}>{t.name}</div><div className="mono muted">{t.min || '0'}+</div></div>)}
        </div>
        <p className="muted" style={{ fontSize: '.82rem', marginTop: 12 }}>New players move fast (big K-factor) until about 10 games, then settle. Wins by a bigger margin earn a small, capped bonus.</p>
      </section>
    </div>
  );
}
