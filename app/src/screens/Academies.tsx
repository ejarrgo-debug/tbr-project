import { motion } from 'motion/react';
import { BadgeCheck, CalendarCheck, Check, Dumbbell, MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ACADEMIES, ME, academy, coach, emirates } from '../data/mock';
import { friendsAt, playersAt, profileOf } from '../data/social';
import { useApp } from '../lib/store';
import { Avatar, CountUp, DemoFlag, PageHead, SectionHead, Seg, Sheet, TierTag } from '../components/ui';
import { FriendStack, PostCard } from '../components/social';

const VIBES = ['All', 'Competitive', 'Family', 'Skills lab', 'Fun first', 'Elite pathway'];

function Banner({ hue, children, h = 120 }: { hue: number; children?: React.ReactNode; h?: number }) {
  return <div style={{ height: h, position: 'relative' }}>
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: `radial-gradient(120% 140% at 85% 0%, hsla(${hue},85%,48%,.6), transparent 60%), linear-gradient(160deg,#17171d,#07070a)` }}>
      <div aria-hidden="true" style={{ position: 'absolute', width: '170%', height: 34, left: '-30%', top: '46%', background: 'var(--blade)', opacity: 0.85, rotate: '-17deg' }} /></div>
    {children}</div>;
}

export default function Academies() {
  const { friends, following, toggleFollow } = useApp();
  const [em, setEm] = useState('All');
  const [vibe, setVibe] = useState('All');
  const [q, setQ] = useState('');
  const list = useMemo(() => ACADEMIES.filter((a) => (em === 'All' || a.emirate === em) && (vibe === 'All' || profileOf(a.id).vibes.some((v) => v.tag === vibe)) && a.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => friendsAt(b.id, friends).length - friendsAt(a.id, friends).length), [em, vibe, q, friends]);
  return (
    <div className="page">
      <PageHead kicker="Academies" title="Find where you" accent="belong." sub="Real vibes, real proof. See who trains there, including your friends, then book a free trial in two taps." right={<DemoFlag />} />
      <div className="section" style={{ display: 'grid', gap: 10 }}>
        <div className="field" style={{ margin: 0 }}><label className="sr-only" htmlFor="aq">Search academies</label>
          <div style={{ position: 'relative' }}><Search size={16} aria-hidden="true" style={{ position: 'absolute', left: 12, top: 14, opacity: 0.6 }} /><input id="aq" className="input" style={{ paddingLeft: 36 }} placeholder="Search academies" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
        <div className="chips" role="group" aria-label="Emirate">{['All', ...emirates.filter((e) => ACADEMIES.some((a) => a.emirate === e))].map((e) => <button key={e} className={`chip${em === e ? ' on' : ''}`} aria-pressed={em === e} onClick={() => setEm(e)}>{e}</button>)}</div>
        <div className="chips" role="group" aria-label="Vibe">{VIBES.map((e) => <button key={e} className={`chip${vibe === e ? ' on' : ''}`} aria-pressed={vibe === e} onClick={() => setVibe(e)}>{e}</button>)}</div>
      </div>
      <div className="grid md-g2 section" style={{ gap: 16 }}>
        {list.map((a, i) => {
          const pr = profileOf(a.id);
          const f = friendsAt(a.id, friends).map((p) => p.id);
          const mine = ME.academyId === a.id;
          return (
            <motion.article key={a.id} className="card" style={{ padding: 0, overflow: 'hidden' }} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
              <Banner hue={pr.hue} h={88}><div style={{ position: 'absolute', left: 16, bottom: -22 }}><Avatar name={a.name} size={56} ring /></div></Banner>
              <div style={{ padding: '30px 16px 16px' }}>
                <div className="row between" style={{ alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <Link to={`/academies/${a.id}`} className="row" style={{ gap: 6 }}><strong style={{ fontSize: '1.1rem' }}>{a.name}</strong><BadgeCheck size={15} color="#39d98a" aria-label="Verified" /></Link>
                    <div className="muted" style={{ fontSize: '.8rem' }}><MapPin size={12} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> {pr.area}</div>
                  </div>
                  {mine ? <span className="tag win">You train here</span> : <button className={`chip${following.includes(a.id) ? ' on' : ''}`} style={{ minHeight: 34 }} aria-pressed={following.includes(a.id)} onClick={() => toggleFollow(a.id)}>{following.includes(a.id) ? 'Following' : 'Follow'}</button>}
                </div>
                <p className="serif" style={{ fontSize: '1.15rem', margin: '10px 0' }}>“{pr.tagline}”</p>
                <div className="row wrap-row" style={{ gap: 6 }}>{pr.vibes.map((v) => <span key={v.tag} className="tag">{v.tag} {v.pct}%</span>)}</div>
                {f.length > 0 ? <div style={{ marginTop: 12 }}><FriendStack ids={f} /></div> : <div className="muted" style={{ marginTop: 12, fontSize: '.8rem' }}>None of your friends train here yet</div>}
                <div className="row between" style={{ marginTop: 14, fontSize: '.82rem' }}>
                  <span><strong className="win-c">+{a.avgImprovement}%</strong> <span className="muted">avg improvement</span></span>
                  <span className="muted">AED {a.monthlyFee}/mo · {a.players} players</span>
                </div>
                <Link to={`/academies/${a.id}`} className="btn btn-blade" style={{ width: '100%', marginTop: 12 }}><span className="shine" />{mine ? 'Open your academy' : pr.trial.price === 0 ? 'See profile · free trial' : 'See profile'}</Link>
              </div>
            </motion.article>
          );
        })}
        {list.length === 0 && <div className="card muted">No academy matches those filters.</div>}
      </div>
    </div>
  );
}

type Tab = 'videos' | 'players' | 'schedule' | 'about';
export function AcademyProfile() {
  const { id } = useParams();
  const a = academy(id);
  const { friends, following, toggleFollow, posts, requestTrial, trials, toast, role, pushNotification } = useApp();
  const [tab, setTab] = useState<Tab>('videos');
  const [trialOpen, setTrialOpen] = useState(false);
  const [sess, setSess] = useState(0);
  if (!a) return <div className="page"><PageHead kicker="Academies" title="Not" accent="found." /></div>;
  const pr = profileOf(a.id);
  const mine = ME.academyId === a.id;
  const f = friendsAt(a.id, friends);
  const roster = playersAt(a.id, friends);
  const myTrial = trials.find((t) => t.academyId === a.id && t.playerId === 'p0');
  const vids = posts.filter((p) => p.by.kind === 'academy' && p.by.id === a.id && !p.sponsored || (p.mine && p.by.id === a.id));
  const isOwner = role === 'academy' && a.id === 'a1';
  return (
    <div className="page">
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <Banner hue={pr.hue} h={130}><div style={{ position: 'absolute', left: 18, bottom: -30 }}><Avatar name={a.name} size={72} ring /></div></Banner>
        <div style={{ padding: '40px 18px 18px' }}>
          <div className="row between wrap-row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <div>
              <h1 className="display h2 row" style={{ gap: 8 }}>{a.name}<BadgeCheck size={20} color="#39d98a" aria-label="Verified academy" /></h1>
              <div className="muted">{pr.area} · {a.ageGroups[0]}–{a.ageGroups[a.ageGroups.length - 1]} · since {a.founded}</div>
              <p className="serif" style={{ fontSize: '1.3rem', margin: '8px 0 0' }}>“{pr.tagline}”</p>
            </div>
            <div className="row wrap-row" style={{ gap: 8 }}>
              {mine && <span className="tag win"><Check size={12} aria-hidden="true" />You train here</span>}
              {isOwner ? <Link to="/studio" className="btn btn-blade btn-sm"><span className="shine" />Post & promote</Link> : (<>
                <button className={`chip${following.includes(a.id) ? ' on' : ''}`} aria-pressed={following.includes(a.id)} onClick={() => toggleFollow(a.id)}>{following.includes(a.id) ? 'Following' : 'Follow'} · {(pr.followers + (following.includes(a.id) ? 1 : 0)).toLocaleString()}</button>
                {!mine && (myTrial ? <span className="tag gold"><CalendarCheck size={12} aria-hidden="true" />Trial {myTrial.status}: {myTrial.session}</span> : <button className="btn btn-blade" onClick={() => setTrialOpen(true)}><span className="shine" />{pr.trial.price === 0 ? 'Book free trial' : `Book trial · AED ${pr.trial.price}`}</button>)}
              </>)}
            </div>
          </div>
          {f.length > 0 && <div className="card" style={{ marginTop: 14, background: 'rgba(227,24,44,.08)', borderColor: 'rgba(227,24,44,.35)' }}><FriendStack ids={f.map((p) => p.id)} size={34} suffix="train here" max={4} /></div>}
          <div className="grid g2 g4" style={{ marginTop: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))' }}>
            {[['Players', a.players, ''], ['Improvement', a.avgImprovement, '%'], ['Attendance', pr.attendance, '%'], ['Stay a 2nd year', pr.retention, '%']].map(([k, v, s]) => <div key={k as string} className="stat"><div className="v chrome-text"><CountUp to={v as number} decimals={k === 'Improvement' ? 1 : 0} suffix={s as string} /></div><div className="mono muted k">{k}</div></div>)}
          </div>
        </div>
      </div>

      <div className="section" style={{ overflowX: 'auto' }}><Seg value={tab} onChange={setTab} label="Academy sections" options={[{ v: 'videos', l: 'Videos' }, { v: 'players', l: `Players · ${roster.length}` }, { v: 'schedule', l: 'Schedule' }, { v: 'about', l: 'Vibe & proof' }]} /></div>

      {tab === 'videos' && (vids.length ? <div className="grid md-g2" style={{ gap: 16, maxWidth: 900 }}>{vids.map((p) => <PostCard key={p.id} post={p} />)}</div> : <div className="card muted">No videos yet. {isOwner && <Link className="blade-c" to="/studio">Post your first run.</Link>}</div>)}

      {tab === 'players' && (
        <div className="card">
          {roster.map((p) => (
            <Link key={p.id} to={`/passport/${p.id}`} className="list-row">
              <Avatar name={p.name} size={40} />
              <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{p.name} {friends.includes(p.id) && <span className="tag win" style={{ marginLeft: 6 }}>Friend</span>}{p.id === 'p0' && <span className="tag" style={{ marginLeft: 6 }}>You</span>}</div><div className="muted" style={{ fontSize: '.8rem' }}>{p.position} · {p.age}</div></div>
              <span className="tnum" style={{ fontWeight: 700 }}>{p.rating1v1}</span><TierTag rating={p.rating1v1} />
            </Link>
          ))}
          <p className="muted" style={{ fontSize: '.76rem', padding: '10px 12px' }}>Players appear here only when they confirm their academy on their Passport.</p>
        </div>
      )}

      {tab === 'schedule' && (
        <div className="grid md-g2" style={{ gap: 16 }}>
          <div className="card">{pr.schedule.map((s) => <div key={s.day + s.time} className="list-row"><span className="display" style={{ width: 52 }}>{s.day}</span><div className="grow">{s.time} · {s.group}</div></div>)}</div>
          <div className="card"><div className="mono muted">Facilities</div><div className="row wrap-row" style={{ gap: 6, margin: '10px 0 14px' }}>{pr.facilities.map((x) => <span key={x} className="tag">{x}</span>)}</div>
            <div className="mono muted">Coaches</div>{pr.coachIds.map((cid) => { const c = coach(cid); return c ? <Link key={cid} to={`/coaches/${cid}`} className="list-row"><Dumbbell size={16} aria-hidden="true" /><div className="grow">{c.name}<div className="muted" style={{ fontSize: '.78rem' }}>{c.specialty.join(' · ')}</div></div><span className="tnum">{c.rating}★</span></Link> : null; })}</div>
        </div>
      )}

      {tab === 'about' && (
        <div className="grid md-g2" style={{ gap: 16 }}>
          <div className="card"><SectionHead title="The vibe" kicker="What players say" />
            {pr.vibes.map((v) => <div key={v.tag} style={{ marginBottom: 12 }}><div className="row between" style={{ fontSize: '.85rem' }}><span>{v.tag}</span><span className="tnum">{v.pct}%</span></div><div className="bar-track"><motion.div className="bar-fill blade" initial={{ scaleX: 0 }} animate={{ scaleX: v.pct / 100 }} transition={{ duration: 0.9 }} /></div></div>)}
            <DemoFlag /></div>
          <div className="card"><SectionHead title="The proof" kicker="From verified Passports" />
            <p style={{ fontSize: '1.05rem' }}>Players here gain <strong className="win-c">+{a.avgImprovement}%</strong> rating on average. Fee: <strong>AED {a.monthlyFee}/month</strong>. {pr.trial.note}.</p>
            <p className="muted" style={{ marginTop: 10, fontSize: '.85rem' }}>Improvement is measured from each player’s Passport before and after joining, so an academy can’t fake it.</p></div>
        </div>
      )}

      <Sheet open={trialOpen} onClose={() => setTrialOpen(false)} label={`Book a trial at ${a.name}`}>
        <h2 className="display h2">Book your trial</h2>
        <p className="muted" style={{ margin: '6px 0 14px' }}>{pr.trial.note}. {a.name} sees your Passport so the coach knows your level before you arrive.</p>
        <div role="radiogroup" aria-label="Trial session" style={{ display: 'grid', gap: 8 }}>
          {pr.schedule.map((s, i) => <button key={i} role="radio" aria-checked={sess === i} className={`card hover row between${sess === i ? ' sel' : ''}`} style={sess === i ? { borderColor: 'var(--blade-hot)' } : undefined} onClick={() => setSess(i)}><span><strong>{s.day} {s.time}</strong> <span className="muted">· {s.group}</span></span>{sess === i && <Check size={18} color="#ff3b4b" aria-hidden="true" />}</button>)}
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn btn-blade grow" onClick={() => { const s = pr.schedule[sess]; requestTrial(a.id, `${s.day} ${s.time} · ${s.group}`); pushNotification({ kind: 'social', text: `Trial requested at ${a.name}: ${s.day} ${s.time}. They’ll confirm soon.`, to: `/academies/${a.id}` }); toast('Trial requested. The academy sees your Passport.'); setTrialOpen(false); }}><span className="shine" />Request trial</button>
          <button className="btn btn-ghost" onClick={() => setTrialOpen(false)}>Cancel</button>
        </div>
        <p className="muted" style={{ fontSize: '.74rem', marginTop: 10 }}>Demo: nothing is sent to a real academy.{pr.trial.price > 0 ? ` The AED ${pr.trial.price} fee would be taken at the venue.` : ''}</p>
      </Sheet>
    </div>
  );
}
