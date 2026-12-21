import { PhotoPicker } from '../components/PhotoPicker';
import { MoreMenu } from '../components/Safety';
import { BadgeCheck, Dumbbell, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Text } from '../components/forms';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Sheet } from '../components/ui';
import { COACH_SPECIALTIES, emirates } from '../data/content';
import type { Coach } from '../data/types';
import { friendly, getCoach, listCoaches, listFollows, listGroups, listPosts, requestSession, setFollow } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import { PostCard } from '../components/social';

export default function Coaches() {
  const q = useQuery('coaches', listCoaches);
  const [s, setS] = useState(''); const [em, setEm] = useState('All'); const [sp, setSp] = useState('All');
  const { coach, role } = useMe();
  const list = (q.data ?? []).filter((c) => (em === 'All' || c.emirate === em) && (sp === 'All' || c.specialty.includes(sp)) && (!s || `${c.name} ${c.headline ?? ''} ${c.specialty.join(' ')}`.toLowerCase().includes(s.toLowerCase())));
  return (
    <div className="page">
      <PageHead kicker="Coach marketplace" title="Find your" accent="coach." sub="Request a session. The coach confirms the time, and you pay them directly." />
      <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
        <div className="search" style={{ flex: 1, minWidth: 200 }}><Search size={18} aria-hidden="true" /><input className="input" aria-label="Search coaches" placeholder="Search by name or skill" value={s} onChange={(e) => setS(e.target.value)} /></div>
        <select className="input" style={{ width: 160 }} aria-label="Emirate" value={em} onChange={(e) => setEm(e.target.value)}>{['All', ...emirates].map((e) => <option key={e}>{e}</option>)}</select>
        <select className="input" style={{ width: 170 }} aria-label="Specialty" value={sp} onChange={(e) => setSp(e.target.value)}>{['All', ...COACH_SPECIALTIES].map((e) => <option key={e}>{e}</option>)}</select>
      </div>
      <div style={{ marginTop: 16 }}>
        {q.loading ? <Loading /> : q.error && !q.data ? <ErrorNote msg={q.error} retry={q.reload} /> : list.length === 0 ? (
          <Empty Icon={Dumbbell} title={(q.data ?? []).length ? 'No coach matches' : 'No coaches yet'} text={(q.data ?? []).length ? 'Clear a filter to see more.' : 'Coaches create their own profile on TBR. Are you one?'} action={role !== 'coach' && !coach ? <Link className="btn btn-ghost" to="/">Add the Coach role from the role menu</Link> : undefined} />
        ) : (
          <div className="grid md-g2" style={{ gap: 12 }}>
            {list.map((c) => (
              <Link key={c.id} to={`/coaches/${c.id}`} className="card hover">
                <div className="row" style={{ gap: 12 }}><Avatar src={c.photo} name={c.name} size={52} /><div style={{ minWidth: 0, flex: 1 }}><div className="row" style={{ gap: 6 }}><strong className="ellipsis">{c.name}</strong>{c.verified && <BadgeCheck size={15} color="#39d98a" aria-label="Verified" />}</div><div className="muted ellipsis" style={{ fontSize: '.82rem' }}>{c.headline ?? c.specialty.slice(0, 2).join(' · ')}</div></div><div style={{ textAlign: 'end' }}><div className="display tnum">AED {c.rate}</div><div className="mono muted" style={{ fontSize: '.6rem' }}>PER HOUR</div></div></div>
                <div className="row wrap-row" style={{ gap: 6, marginTop: 12 }}>{c.specialty.map((t) => <span key={t} className="tag">{t}</span>)}{c.emirate && <span className="tag">{c.emirate}</span>}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CoachProfile() {
  const { id } = useParams();
  const q = useQuery(`coach:${id}`, () => getCoach(id!));
  const posts = useQuery(`posts:coach:${id}`, () => listPosts(undefined, { coachId: id, limit: 6 }));
  const groups = useQuery('groups', listGroups);
  const { userId, role } = useMe();
  const me = useMyPlayer();
  const toast = useApp((s) => s.toast);
  const follows = useQuery(userId ? 'follows' : null, listFollows);
  const [open, setOpen] = useState(false);
  if (q.loading) return <div className="page"><Loading rows={3} /></div>;
  const c = q.data;
  if (!c) return <div className="page"><Empty title="Coach not found" action={<Link className="btn btn-ghost" to="/coaches">All coaches</Link>} /></div>;
  const following = (follows.data ?? []).some((f) => f.kind === 'coach' && f.id === c.id);
  const mine = c.profileId === userId;
  const gs = (groups.data ?? []).filter((g) => g.coachId === c.id);
  return (
    <div className="page">
      <div className="card notch" style={{ marginTop: 20 }}>
        <div className="row" style={{ gap: 16 }} data-flight-target>{c.profileId === userId ? <PhotoPicker name={c.name} src={c.photo} size={72} ring target={{ kind: 'coach', id: c.id }} /> : <Avatar src={c.photo} name={c.name} size={72} ring />}<div style={{ flex: 1, minWidth: 0 }}><div className="row" style={{ gap: 8 }}><h1 className="display h2 ellipsis">{c.name}</h1>{c.profileId !== userId && <MoreMenu target={{ kind: 'coach', id: c.id, label: `Coach ${c.name}` }} ownerProfileId={c.profileId} ownerName={c.name.split(' ')[0]} />}{c.verified ? <BadgeCheck size={20} color="#39d98a" aria-label="Verified by TBR" /> : <span className="tag">Claimed</span>}</div><div className="muted">{c.headline ?? c.specialty.join(' · ')}</div><div className="mono muted" style={{ marginTop: 4 }}>{[c.emirate, c.years ? `${c.years} yrs coaching` : '', c.languages.join(', ')].filter(Boolean).join(' · ')}</div></div></div>
        {c.bio && <p style={{ marginTop: 16 }}>{c.bio}</p>}
        <div className="row wrap-row" style={{ gap: 6, marginTop: 14 }}>{c.specialty.map((t) => <span key={t} className="tag blade">{t}</span>)}{c.certs.map((t) => <span key={t} className="tag">{t}{c.verified ? '' : ' (claimed)'}</span>)}</div>
        <div className="hr" />
        <div className="row between"><div><div className="display tnum" style={{ fontSize: '1.6rem' }}>AED {c.rate}</div><div className="mono muted">PER HOUR · PAID DIRECTLY TO THE COACH</div></div>
          <div className="row" style={{ gap: 8 }}>
            {userId && !mine && <button className={`btn ${following ? 'btn-chrome' : 'btn-ghost'}`} aria-pressed={following} onClick={async () => { await setFollow(userId, { kind: 'coach', id: c.id }, !following); toast(following ? 'Unfollowed' : `Following ${c.name.split(' ')[0]}`); }}>{following ? 'Following' : 'Follow'}</button>}
            {!mine && me && (role === 'player' || role === 'parent') && <button className="btn btn-blade" onClick={() => setOpen(true)}><span className="shine" />Request a session</button>}
            {mine && <Link className="btn btn-ghost" to="/coach-hq">Open Coach HQ</Link>}
          </div></div>
      </div>
      {gs.length > 0 && <section className="section"><h2 className="display h3" style={{ marginBottom: 10 }}>Groups</h2><div className="col" style={{ gap: 8 }}>{gs.map((g) => <Link key={g.id} to="/groups" className="card hover row between"><span><strong>{g.title}</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>{g.whenLabel} · {g.members.length}/{g.spots}</span></span><span className="display tnum">{g.price ? `AED ${g.price}` : 'Free'}</span></Link>)}</div></section>}
      {(posts.data ?? []).length > 0 && <section className="section"><h2 className="display h3" style={{ marginBottom: 10 }}>Latest</h2><div className="col" style={{ gap: 14 }}>{(posts.data ?? []).map((p) => <PostCard key={p.id} post={p} />)}</div></section>}
      {me && <RequestSheet open={open} onClose={() => setOpen(false)} coach={c} playerId={me.id} uid={userId!} />}
    </div>
  );
}

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function RequestSheet({ open, onClose, coach, playerId, uid }: { open: boolean; onClose: () => void; coach: Coach; playerId: string; uid: string }) {
  const toast = useApp((s) => s.toast);
  const [at, setAt] = useState(localInput(new Date(Date.now() + 48 * 3600e3))); const [note, setNote] = useState(''); const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label="Request a session">
      <h2 className="display h2">Request a session</h2>
      <p className="muted" style={{ margin: '6px 0 14px', fontSize: '.88rem' }}>{coach.name} will confirm or suggest another time. You pay the coach directly after the session: AED {coach.rate}/hour.</p>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); const w = new Date(at); if (isNaN(+w) || +w < Date.now()) return setErr('Pick a time in the future.'); try { await requestSession({ uid, coachId: coach.id, playerId, startsAt: w.toISOString(), note, label: `1h with ${coach.name}`, amount: coach.rate }); toast('Request sent'); onClose(); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Text id="rq-t" label="Preferred time" type="datetime-local" value={at} set={setAt} />
        <Text id="rq-n" label="What do you want to work on?" value={note} set={setNote} maxLength={160} placeholder="Left-hand finishing" />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Send request</button>
      </form>
    </Sheet>
  );
}
