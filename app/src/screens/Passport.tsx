import { LOGO } from '../lib/assets';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, BookmarkCheck, Crown, Globe, Play, Plane, RotateCcw, School, Share2, ShieldCheck, Swords, UserCheck, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ME, academy, court, player } from '../data/mock';
import type { Player } from '../data/types';
import { stakes } from '../lib/rating';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, Radar, RatingRing, Rise, Seg, SkillBar, Sparkline, Stagger, Tilt, TierTag, Verifications } from '../components/ui';

function QR({ text, size = 120 }: { text: string; size?: number }) {
  const cells = useMemo(() => {
    let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const n = 21, out: boolean[] = [];
    for (let i = 0; i < n * n; i++) { h = (h * 1103515245 + 12345) >>> 0; out.push((h >> 16) % 2 === 0); }
    return { n, out };
  }, [text]);
  const s = size / cells.n;
  const finder = (x: number, y: number) => (<g key={`${x}${y}`}><rect x={x * s} y={y * s} width={7 * s} height={7 * s} fill="#0d0d10" /><rect x={(x + 1) * s} y={(y + 1) * s} width={5 * s} height={5 * s} fill="#eeeae2" /><rect x={(x + 2) * s} y={(y + 2) * s} width={3 * s} height={3 * s} fill="#0d0d10" /></g>);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Passport share code (demo)" style={{ background: '#eeeae2', padding: 6, boxSizing: 'content-box' }}>
      {cells.out.map((on, i) => { const x = i % cells.n, y = Math.floor(i / cells.n); if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) return null; return on ? <rect key={i} x={x * s} y={y * s} width={s} height={s} fill="#0d0d10" /> : null; })}
      {finder(0, 0)}{finder(14, 0)}{finder(0, 14)}
    </svg>
  );
}

function IdCard({ p, rating }: { p: Player; rating: number }) {
  const [flipped, setFlipped] = useState(false);
  const ac = academy(p.academyId);
  return (
    <Tilt max={8}>
      <motion.div animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} style={{ transformStyle: 'preserve-3d', position: 'relative', aspectRatio: '1.586', maxWidth: 460, width: '100%' }}>
        {/* front */}
        <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(135deg, #1a1a21 0%, #0b0b0f 55%, #2a0509 100%)', border: '1px solid rgba(233,233,238,.18)', boxShadow: '0 30px 80px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.12)', padding: 18, display: 'flex', flexDirection: 'column' }}>
          <div aria-hidden="true" style={{ position: 'absolute', width: '160%', height: 46, background: 'var(--blade)', rotate: '-17deg', left: '-30%', top: '58%', opacity: 0.9, boxShadow: '0 0 40px rgba(227,24,44,.6)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', right: -30, top: -20, fontFamily: 'var(--display)', fontWeight: 900, fontStyle: 'italic', fontSize: 180, lineHeight: 1, color: 'rgba(233,233,238,.04)' }}>{p.position}</div>
          <div className="row between" style={{ position: 'relative' }}>
            <img src={LOGO} alt="" style={{ height: 26, width: 'auto' }} />
            <span className="mono" style={{ fontSize: '.6rem', color: 'var(--chrome-2)' }}>TBR PASSPORT · UAE</span>
          </div>
          <div className="row" style={{ marginTop: 'auto', position: 'relative', alignItems: 'flex-end', gap: 14 }}>
            <Avatar name={p.name} size={68} ring />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="display chrome-text" style={{ fontSize: 'clamp(1.35rem, 5vw, 1.9rem)', fontStretch: '88%', lineHeight: 0.95 }}>{p.name}</div>
              <div className="mono" style={{ color: 'var(--chrome-2)', fontSize: '.62rem', marginTop: 4 }}>{p.position} · {p.heightCm}cm · {p.age}y · {p.emirate}</div>
            </div>
            <div style={{ textAlign: 'right' }}><div className="display" style={{ fontSize: '2rem', color: '#fff' }}>{rating}</div><div className="mono" style={{ fontSize: '.55rem', color: 'var(--chrome-2)' }}>1V1 RTG</div></div>
          </div>
          <div className="row between" style={{ position: 'relative', marginTop: 12, fontSize: '.62rem' }}>
            <span className="mono" style={{ color: 'var(--chrome-2)' }}>{ac?.name ?? 'Independent'}</span>
            <span className="mono" style={{ color: 'var(--win)' }}>● VERIFIED</span>
          </div>
        </div>
        {/* back */}
        <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', rotate: 'y 180deg', borderRadius: 14, overflow: 'hidden', background: 'var(--bone)', color: 'var(--ink)', padding: 18, display: 'flex', gap: 16, alignItems: 'center' }}>
          <QR text={p.handle} size={110} />
          <div style={{ minWidth: 0 }}>
            <div className="mono" style={{ color: '#55524c', fontSize: '.62rem' }}>Scan to verify</div>
            <div className="display" style={{ fontSize: '1.4rem', margin: '6px 0' }}>{p.handle}</div>
            <div style={{ fontSize: '.78rem', color: '#55524c', lineHeight: 1.4 }}>ID {p.id.toUpperCase()}-{p.born}-{p.emirate.slice(0, 3).toUpperCase()}<br />Record travels with the player: academy, school or country.</div>
          </div>
        </div>
      </motion.div>
      <button className="link-more" onClick={() => setFlipped((f) => !f)} style={{ marginTop: 6 }}><RotateCcw size={14} aria-hidden="true" /> Flip card</button>
    </Tilt>
  );
}

type Tab = 'overview' | 'games' | 'evals' | 'tests' | 'journey';

export default function Passport() {
  const { id } = useParams();
  const p = player(id) ?? ME;
  const isMe = p.id === 'p0';
  const { myRating, myHistory, myLog, shortlist, toggleShortlist, toast, role, sendChallenge, friends, toggleFriend } = useApp();
  const rating = isMe ? myRating : p.rating1v1;
  const history = isMe ? myHistory : p.history;
  const log = isMe ? myLog : p.log;
  const [tab, setTab] = useState<Tab>('overview');
  const nav = useNavigate();
  const listed = shortlist.includes(p.id);
  const st = stakes(myRating, p.rating1v1, ME.games);
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

  return (
    <div className="page">
      <div className="grid lg-split" style={{ gap: 24, paddingTop: 20 }}>
        <Stagger>
          <Rise><div className="row between"><div className="mono kicker">{isMe ? 'Your Passport' : 'Player Passport'}</div><DemoFlag /></div></Rise>
          <Rise><div style={{ marginTop: 14 }}><IdCard p={p} rating={rating} /></div></Rise>
          <Rise><div style={{ marginTop: 10 }}><Verifications list={p.verifications} /></div></Rise>
          {academy(p.academyId) && <Rise><Link to={`/academies/${p.academyId}`} className="card hover row between" style={{ marginTop: 12, padding: '10px 14px' }}><span className="row" style={{ gap: 10 }}><Avatar name={academy(p.academyId)!.name} size={34} /><span><span className="mono muted" style={{ display: 'block' }}>Trains at</span><strong>{academy(p.academyId)!.name}</strong></span></span><span className="muted">View academy →</span></Link></Rise>}
          <Rise>
            <div className="row wrap-row" style={{ marginTop: 16 }}>
              {!isMe && role === 'player' && <button className="btn btn-blade" onClick={() => { sendChallenge({ fromId: 'p0', toId: p.id, courtId: 'c1', when: 'Tomorrow 20:00', mode: '1v1', firstTo: 11 }); toast(`Challenge sent to ${p.name.split(' ')[0]}`); nav('/play'); }}><span className="shine" /><Swords size={16} aria-hidden="true" />Challenge · +{st.win}/{st.loss}</button>}
              {!isMe && (role === 'scout' || role === 'academy' || role === 'federation') && <button className={`btn ${listed ? 'btn-chrome' : 'btn-blade'}`} onClick={() => { toggleShortlist(p.id); toast(listed ? 'Removed from shortlist' : 'Added to shortlist'); }}>{listed ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}{listed ? 'Shortlisted' : 'Shortlist'}</button>}
              {!isMe && role === 'player' && <button className="btn btn-ghost" aria-pressed={friends.includes(p.id)} onClick={() => { toggleFriend(p.id); toast(friends.includes(p.id) ? `Removed ${p.name.split(' ')[0]} from your circle` : `${p.name.split(' ')[0]} added to your circle`); }}>{friends.includes(p.id) ? <UserCheck size={16} aria-hidden="true" /> : <UserPlus size={16} aria-hidden="true" />}{friends.includes(p.id) ? 'In your circle' : 'Add friend'}</button>}
              {isMe && <Link to="/reel/latest" className="btn btn-blade"><span className="shine" /><Play size={16} aria-hidden="true" />Latest reel</Link>}
              <button className="btn btn-ghost" onClick={async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: `${p.name} · TBR Passport`, url }); else { await navigator.clipboard.writeText(url); toast('Passport link copied'); } } catch { /* cancelled */ } }}><Share2 size={16} aria-hidden="true" />Share</button>
            </div>
          </Rise>
        </Stagger>

        <motion.div className="card" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <div className="row" style={{ gap: 20, alignItems: 'center' }}>
            <RatingRing rating={rating} size={140} />
            <div className="col" style={{ gap: 12, flex: 1 }}>
              <div className="row between"><span className="muted">5v5 rating</span><strong className="tnum">{p.rating5v5}</strong></div>
              <div className="row between"><span className="muted">Record</span><strong className="tnum">{p.wins}–{p.games - p.wins}</strong></div>
              <div className="row between"><span className="muted">Win rate</span><strong className="tnum">{Math.round((p.wins / p.games) * 100)}%</strong></div>
              <div className="row between"><span className="muted">Streak</span><strong className={p.streak > 0 ? 'win-c' : 'blade-c'}>{p.streak > 0 ? `W${p.streak}` : `L${-p.streak || 1}`}</strong></div>
            </div>
          </div>
          <div className="hr" />
          <div className="row between"><span className="mono muted">12-month trend</span><TierTag rating={rating} /></div>
          <div style={{ marginTop: 10 }}><Sparkline data={history} h={90} labels={months} showDots /></div>
          {p.kingOf.length > 0 && <div className="row wrap-row" style={{ marginTop: 14, gap: 6 }}>{p.kingOf.map((c) => <span key={c} className="tag gold"><Crown size={12} aria-hidden="true" />King · {court(c)?.name}</span>)}</div>}
        </motion.div>
      </div>

      <div className="section" style={{ overflowX: 'auto' }}>
        <Seg value={tab} onChange={setTab} label="Passport sections" options={[{ v: 'overview', l: 'Skills' }, { v: 'games', l: 'Games' }, { v: 'evals', l: 'Coach evals' }, { v: 'tests', l: 'Tests' }, { v: 'journey', l: 'Journey' }]} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} style={{ marginTop: 16 }}>
          {tab === 'overview' && (
            <div className="grid md-g2" style={{ gap: 16 }}>
              <div className="card" style={{ display: 'grid', placeItems: 'center' }}><Radar skills={p.skills} size={280} /></div>
              <div className="card col" style={{ gap: 16 }}>
                {Object.entries(p.skills).map(([k, v]) => <SkillBar key={k} label={k === 'iq' ? 'Basketball IQ' : k} value={v} prev={isMe ? v - [4, 6, 3, 2, 1, 5][Object.keys(p.skills).indexOf(k)] : undefined} />)}
                <p className="muted" style={{ fontSize: '.78rem' }}>Built from AI-tracked games and coach evaluations. Change shown vs. 3 months ago.</p>
              </div>
            </div>
          )}
          {tab === 'games' && (
            <div className="card">
              {log.map((g) => (
                <div key={g.id} className="list-row">
                  <div style={{ width: 46, textAlign: 'center' }}><div className={`display ${g.won ? 'win-c' : 'blade-c'}`} style={{ fontSize: '1.4rem' }}>{g.won ? 'W' : 'L'}</div><div className="mono muted" style={{ fontSize: '.6rem' }}>{g.mode}</div></div>
                  <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>vs {g.opponentId ? <Link to={`/passport/${g.opponentId}`}>{g.opponent}</Link> : g.opponent}</div><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{g.date} · {g.court} · {g.stats.fg} FG · <ShieldCheck size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> {g.verifiedBy}</div></div>
                  <div style={{ textAlign: 'right' }}><div className="tnum" style={{ fontWeight: 700 }}>{g.score[0]}–{g.score[1]}</div><div className={`tnum ${g.delta >= 0 ? 'win-c' : 'blade-c'}`} style={{ fontSize: '.8rem' }}>{g.delta >= 0 ? '+' : ''}{g.delta}</div></div>
                </div>
              ))}
            </div>
          )}
          {tab === 'evals' && (
            <div className="grid md-g2" style={{ gap: 12 }}>
              {p.evaluations.map((e) => (
                <div key={e.id} className="card notch">
                  <div className="row"><Avatar name={e.coach} size={40} /><div><div style={{ fontWeight: 600 }}>{e.coach}</div><div className="mono muted">{e.date} · Verified coach</div></div></div>
                  <p className="serif" style={{ fontSize: '1.2rem', lineHeight: 1.35, margin: '14px 0' }}>“{e.summary}”</p>
                  <div className="row wrap-row" style={{ gap: 6 }}>{e.focus.map((f) => <span key={f} className="tag blade">Focus · {f}</span>)}</div>
                </div>
              ))}
            </div>
          )}
          {tab === 'tests' && (
            <div className="grid md-g2" style={{ gap: 12 }}>
              {p.tests.map((t, i) => (
                <motion.div key={t.name} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                  <div className="row between"><span style={{ fontWeight: 600 }}>{t.name}</span>{t.best === t.value && t.best > 0 && <span className="tag gold">PB</span>}</div>
                  <div className="row between" style={{ alignItems: 'flex-end', marginTop: 10 }}>
                    <div className="display chrome-text" style={{ fontSize: '2.2rem' }}>{t.value}<span style={{ fontSize: '1rem' }}>{t.unit}</span></div>
                    <div style={{ textAlign: 'right' }}><div className="tnum" style={{ fontWeight: 700 }}>{t.percentile}th</div><div className="mono muted">pct · age {p.age}</div></div>
                  </div>
                  <div className="bar-track" style={{ marginTop: 10 }}><motion.div className="bar-fill blade" initial={{ scaleX: 0 }} animate={{ scaleX: t.percentile / 100 }} transition={{ duration: 1, delay: 0.2 + i * 0.06 }} /></div>
                </motion.div>
              ))}
            </div>
          )}
          {tab === 'journey' && (
            <div className="card">
              <p className="muted" style={{ marginBottom: 16 }}>Moved academy, school or country? The record moves too. Nothing resets.</p>
              <ol style={{ listStyle: 'none', padding: 0, position: 'relative' }}>
                <div aria-hidden="true" style={{ position: 'absolute', left: 17, top: 8, bottom: 8, width: 2, background: 'linear-gradient(var(--blade), var(--rule))' }} />
                {[...p.moves, { from: '', to: academy(p.academyId)?.name ?? 'Independent', date: 'Now', kind: 'academy' as const }].map((m, i) => (
                  <motion.li key={i} className="row" style={{ gap: 14, padding: '10px 0', alignItems: 'flex-start' }} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }}>
                    <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--pitch-3)', border: '2px solid var(--blade)', display: 'grid', placeItems: 'center', flex: 'none', position: 'relative' }}>{m.kind === 'country' ? <Plane size={15} aria-hidden="true" /> : m.kind === 'school' ? <School size={15} aria-hidden="true" /> : <Globe size={15} aria-hidden="true" />}</span>
                    <div><div className="mono muted">{m.date}</div><div style={{ fontWeight: 600 }}>{m.from ? <>{m.from} <span className="blade-c">→</span> {m.to}</> : <>Currently at {m.to}</>}</div><div className="muted" style={{ fontSize: '.8rem' }}>{m.from ? 'Full history carried over, verified by both sides' : `${p.games} verified games on record`}</div></div>
                  </motion.li>
                ))}
              </ol>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
