import { PhotoPicker } from '../components/PhotoPicker';
import { MoreMenu } from '../components/Safety';
import { motion } from 'motion/react';
import { BadgeCheck, CalendarCheck, Check, MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FriendStack, PostCard, friendsAt, useFriends } from '../components/social';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Seg, Sheet, TierTag } from '../components/ui';
import { VIBE_TAGS, emirates } from '../data/content';
import type { Academy } from '../data/types';
import { academyMembers, followCounts, friendly, getAcademy, listAcademies, listFollows, listPosts, listTrials, memberCounts, requestTrial, setFollow } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

export function Banner({ hue, children, h = 120 }: { hue: number; children?: React.ReactNode; h?: number }) {
  return <div style={{ height: h, position: 'relative' }}>
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: `radial-gradient(120% 140% at 85% 0%, hsla(${hue},85%,48%,.6), transparent 60%), linear-gradient(160deg,#17171d,#07070a)` }}>
      <div aria-hidden="true" style={{ position: 'absolute', width: '170%', height: 34, left: '-30%', top: '46%', background: 'var(--blade)', opacity: 0.85, rotate: '-17deg' }} /></div>
    {children}</div>;
}

export default function Academies() {
  const { players, role, academies: owned } = useMe();
  const friends = useFriends();
  const [em, setEm] = useState('All'); const [vibe, setVibe] = useState('All'); const [q, setQ] = useState('');
  const aq = useQuery('academies', listAcademies); const mc = useQuery('members', memberCounts);
  const myAcademyIds = players.map((p) => p.academyId);
  const list = useMemo(() => (aq.data ?? []).filter((a) => (em === 'All' || a.emirate === em) && (vibe === 'All' || a.vibes.includes(vibe)) && `${a.name} ${a.area}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => friendsAt(friends, b.id).length - friendsAt(friends, a.id).length), [aq.data, em, vibe, q, friends]);
  return (
    <div className="page">
      <PageHead kicker="Academies" title="Find where you" accent="belong." sub="See who trains there, including your friends, then request a trial in two taps." />
      <div className="section" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }}>
        <div className="search"><Search size={16} aria-hidden="true" /><input className="input" aria-label="Search academies" placeholder="Search academies" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="chips" role="group" aria-label="Emirate">{['All', ...emirates].map((e) => <button key={e} className={`chip${em === e ? ' on' : ''}`} aria-pressed={em === e} onClick={() => setEm(e)}>{e}</button>)}</div>
        <div className="chips" role="group" aria-label="Vibe">{['All', ...VIBE_TAGS].map((e) => <button key={e} className={`chip${vibe === e ? ' on' : ''}`} aria-pressed={vibe === e} onClick={() => setVibe(e)}>{e}</button>)}</div>
      </div>
      {aq.loading ? <Loading /> : aq.error && !aq.data ? <ErrorNote msg={aq.error} retry={aq.reload} /> : list.length === 0 ? (
        <Empty title={(aq.data ?? []).length ? 'No academy matches' : 'No academies yet'} text={(aq.data ?? []).length ? 'Clear a filter to see more.' : 'Academies create their own page on TBR, with trials, schedule and videos.'} action={role !== 'academy' && !owned.length ? <span className="muted" style={{ fontSize: '.85rem' }}>Run an academy? Add the Academy role from the role menu.</span> : undefined} />
      ) : (
        <div className="grid md-g2 section" style={{ gap: 16 }}>
          {list.map((a, i) => {
            const f = friendsAt(friends, a.id); const mine = myAcademyIds.includes(a.id);
            return (
              <motion.article key={a.id} className="card" style={{ padding: 0, overflow: 'hidden' }} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                <Banner hue={a.hue} h={88}><div style={{ position: 'absolute', left: 16, bottom: -22 }}><Avatar src={a.photo} name={a.name} size={56} ring /></div></Banner>
                <div style={{ padding: '30px 16px 16px' }}>
                  <div className="row between" style={{ alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/academies/${a.id}`} className="row" style={{ gap: 6, minHeight: 36 }}><strong style={{ fontSize: '1.1rem' }}>{a.name}</strong>{a.licensed && <BadgeCheck size={15} color="#39d98a" aria-label="Verified" />}</Link>
                      <div className="muted" style={{ fontSize: '.8rem' }}><MapPin size={12} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> {[a.area, a.emirate].filter(Boolean).join(', ')}</div>
                    </div>
                    {mine && <span className="tag win">You train here</span>}
                  </div>
                  {a.tagline && <p className="serif" style={{ fontSize: '1.15rem', margin: '10px 0' }}>“{a.tagline}”</p>}
                  <div className="row wrap-row" style={{ gap: 6 }}>{a.vibes.map((v) => <span key={v} className="tag">{v}</span>)}{a.ageGroups.slice(0, 3).map((g) => <span key={g} className="tag">{g}</span>)}</div>
                  {f.length > 0 ? <div style={{ marginTop: 12 }}><FriendStack people={f} /></div> : <div className="muted" style={{ marginTop: 12, fontSize: '.8rem' }}>None of your friends train here yet</div>}
                  <div className="row between" style={{ marginTop: 14, fontSize: '.82rem' }}><span className="muted">{mc.data?.[a.id] ?? 0} player{(mc.data?.[a.id] ?? 0) === 1 ? '' : 's'}</span><span className="muted">{a.monthlyFee ? `AED ${a.monthlyFee}/mo` : 'Fee on request'}</span></div>
                  <Link to={`/academies/${a.id}`} className="btn btn-blade" style={{ width: '100%', marginTop: 12 }}><span className="shine" />{owned.some((o) => o.id === a.id) ? 'Open your page' : a.trialPrice === 0 ? 'See profile · free trial' : 'See profile'}</Link>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}

type Tab = 'videos' | 'players' | 'schedule' | 'about';
export function AcademyProfile() {
  const { id } = useParams();
  const { userId, academies: owned } = useMe();
  const me = useMyPlayer();
  const toast = useApp((s) => s.toast);
  const friends = useFriends();
  const aq = useQuery(`academy:${id}`, () => getAcademy(id!));
  const roster = useQuery(`roster:${id}`, () => academyMembers(id!));
  const posts = useQuery(`posts:academy:${id}`, () => listPosts(userId, { academyId: id }));
  const fc = useQuery('followcounts', followCounts);
  const follows = useQuery(userId ? 'follows' : null, listFollows);
  const trials = useQuery(userId ? `trials:${userId}` : null, listTrials);
  const [tab, setTab] = useState<Tab>('videos'); const [trialOpen, setTrialOpen] = useState(false);
  if (aq.loading) return <div className="page"><Loading rows={3} /></div>;
  const a = aq.data;
  if (!a) return <div className="page"><Empty title="Academy not found" action={<Link className="btn btn-ghost" to="/academies">All academies</Link>} /></div>;
  const isOwner = owned.some((o) => o.id === a.id);
  const confirmed = (roster.data ?? []).filter((p) => p.academyConfirmed);
  const f = friendsAt(friends, a.id);
  const following = (follows.data ?? []).some((x) => x.kind === 'academy' && x.id === a.id);
  const mine = !!me && me.academyId === a.id && me.academyConfirmed;
  const myTrial = (trials.data ?? []).find((t) => t.academyId === a.id && me && t.player.id === me.id && t.status !== 'declined');
  return (
    <div className="page">
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <Banner hue={a.hue} h={130}><div data-flight-target style={{ position: 'absolute', left: 18, bottom: -30 }}>{a.ownerId === userId ? <PhotoPicker name={a.name} src={a.photo} size={72} ring target={{ kind: 'academy', id: a.id }} /> : <Avatar src={a.photo} name={a.name} size={72} ring />}</div></Banner>
        <div style={{ padding: '40px 18px 18px' }}>
          <div className="row between wrap-row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <div>
              <h1 className="display h2 row" style={{ gap: 8 }}>{a.name}{a.licensed && <BadgeCheck size={20} color="#39d98a" aria-label="Verified academy" />}{a.ownerId !== userId && <MoreMenu target={{ kind: 'academy', id: a.id, label: `Academy ${a.name}` }} ownerProfileId={a.ownerId} ownerName={a.name} />}</h1>
              <div className="muted">{[a.area, a.emirate, a.ageGroups.length ? a.ageGroups.join(' · ') : '', a.founded ? `since ${a.founded}` : ''].filter(Boolean).join(' · ')}</div>
              {a.tagline && <p className="serif" style={{ fontSize: '1.3rem', margin: '8px 0 0' }}>“{a.tagline}”</p>}
            </div>
            <div className="row wrap-row" style={{ gap: 8 }}>
              {mine && <span className="tag win"><Check size={12} aria-hidden="true" />You train here</span>}
              {isOwner ? <><Link to="/studio" className="btn btn-blade btn-sm"><span className="shine" />Post and promote</Link><Link to="/academy" className="btn btn-ghost btn-sm">Dashboard</Link></> : (<>
                {userId && <button className={`chip${following ? ' on' : ''}`} aria-pressed={following} onClick={async () => { try { await setFollow(userId, { kind: 'academy', id: a.id }, !following); toast(following ? 'Unfollowed' : 'Following'); } catch (e) { toast((e as Error).message); } }}>{following ? 'Following' : 'Follow'} · {fc.data?.[`academy:${a.id}`] ?? 0}</button>}
                {me && !mine && (myTrial ? <span className="tag gold"><CalendarCheck size={12} aria-hidden="true" />Trial {myTrial.status}: {myTrial.session}</span> : <button className="btn btn-blade" onClick={() => setTrialOpen(true)}><span className="shine" />{a.trialPrice === 0 ? 'Request free trial' : `Request trial · AED ${a.trialPrice}`}</button>)}
              </>)}
            </div>
          </div>
          {f.length > 0 && <div className="card" style={{ marginTop: 14, background: 'rgba(227,24,44,.08)', borderColor: 'rgba(227,24,44,.35)' }}><FriendStack people={f} size={34} max={4} /></div>}
        </div>
      </div>

      <div className="section" style={{ overflowX: 'auto' }}><Seg value={tab} onChange={setTab} label="Academy sections" options={[{ v: 'videos', l: 'Videos' }, { v: 'players', l: `Players · ${confirmed.length}` }, { v: 'schedule', l: 'Schedule' }, { v: 'about', l: 'About' }]} /></div>

      {tab === 'videos' && (posts.loading ? <Loading rows={2} /> : (posts.data ?? []).length ? <div className="grid md-g2" style={{ gap: 16, maxWidth: 900 }}>{(posts.data ?? []).map((p) => <PostCard key={p.id} post={p} friends={friends} />)}</div> : <Empty title="No videos yet" action={isOwner ? <Link className="btn btn-blade" to="/studio">Post the first one</Link> : undefined} />)}

      {tab === 'players' && (confirmed.length ? (
        <div className="card">
          {confirmed.map((p) => (
            <Link key={p.id} to={`/passport/${p.id}`} className="list-row">
              <Avatar src={p.photo} name={p.name} size={40} />
              <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{p.name} {friends.some((x) => x.id === p.id) && <span className="tag win" style={{ marginInlineStart: 6 }}>Friend</span>}</div><div className="muted" style={{ fontSize: '.78rem' }}>{p.age}y · {p.games} games</div></div>
              <span className="tnum" style={{ fontWeight: 700 }}>{p.rating1v1}</span><TierTag rating={p.rating1v1} />
            </Link>
          ))}
          <p className="muted" style={{ fontSize: '.76rem', padding: '10px 12px' }}>Players appear here only after the academy confirms them.</p>
        </div>
      ) : <Empty title="No confirmed players yet" text="Players show up here once the academy confirms they train there." />)}

      {tab === 'schedule' && (
        <div className="grid md-g2" style={{ gap: 16 }}>
          <div className="card">{a.schedule.length ? a.schedule.map((s) => <div key={s.day + s.time + s.group} className="list-row"><span className="display" style={{ width: 52 }}>{s.day}</span><div className="grow">{s.time} · {s.group}</div></div>) : <p className="muted">No schedule published yet.</p>}</div>
          <div className="card"><div className="mono muted">Facilities</div><div className="row wrap-row" style={{ gap: 6, margin: '10px 0 0' }}>{a.facilities.length ? a.facilities.map((x) => <span key={x} className="tag">{x}</span>) : <span className="muted">Not listed</span>}</div></div>
        </div>
      )}

      {tab === 'about' && (
        <div className="card" style={{ maxWidth: 560 }}>
          <p><strong>{a.monthlyFee ? `AED ${a.monthlyFee}/month` : 'Fee on request'}</strong>. {a.trialPrice === 0 ? 'Free trial session.' : `Trial session AED ${a.trialPrice}, paid at the venue.`} {a.trialNote}</p>
          {a.vibes.length > 0 && <div className="row wrap-row" style={{ gap: 6, marginTop: 12 }}>{a.vibes.map((v) => <span key={v} className="tag">{v}</span>)}</div>}
          {!a.licensed && <p className="muted" style={{ marginTop: 12, fontSize: '.8rem' }}>This academy page is self-published. A green tick means TBR has verified it.</p>}
        </div>
      )}
      {me && <TrialSheet open={trialOpen} onClose={() => setTrialOpen(false)} a={a} playerId={me.id} />}
    </div>
  );
}

function TrialSheet({ open, onClose, a, playerId }: { open: boolean; onClose: () => void; a: Academy; playerId: string }) {
  const toast = useApp((s) => s.toast);
  const options = a.schedule.length ? a.schedule.map((s) => `${s.day} ${s.time} · ${s.group}`) : ['Any session. The academy will contact you.'];
  const [i, setI] = useState(0); const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label={`Request a trial at ${a.name}`}>
      <h2 className="display h2">Request your trial</h2>
      <p className="muted" style={{ margin: '6px 0 14px' }}>{a.trialNote || 'Bring shoes and water.'} {a.name} sees your Passport so the coach knows your level before you arrive.</p>
      <div role="radiogroup" aria-label="Trial session" style={{ display: 'grid', gap: 8 }}>
        {options.map((s, k) => <button key={k} role="radio" aria-checked={i === k} className="card hover" style={{ textAlign: 'start', borderColor: i === k ? 'var(--blade-hot)' : undefined }} onClick={() => setI(k)}>{s}</button>)}
      </div>
      {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn btn-blade" style={{ flex: 1 }} onClick={async () => { try { await requestTrial(a.id, playerId, options[i]); toast('Trial requested. The academy will confirm.'); onClose(); } catch (e) { setErr(friendly((e as Error).message)); } }}>Send request</button>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      </div>
      {a.trialPrice > 0 && <p className="muted" style={{ fontSize: '.74rem', marginTop: 10 }}>The AED {a.trialPrice} fee is paid at the venue.</p>}
    </Sheet>
  );
}
