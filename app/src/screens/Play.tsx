import { motion } from 'motion/react';
import { Check, Search, Swords, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Provisional, Seg, TierTag } from '../components/ui';
import { acceptFriend, cancelChallenge, confirmGame, listChallenges, listCourts, listFriendships, listPendingGames, listPlayers, removeFriend, requestFriend, respondChallenge, sendChallenge } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { invalidate, useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import { emirates } from '../data/content';
import type { Player } from '../data/types';
import { Sheet } from '../components/ui';
import { Pick } from '../components/forms';

type Tab = 'challenges' | 'confirm' | 'friends' | 'find';

export default function Play() {
  const me = useMyPlayer();
  const { players } = useMe();
  const ids = players.map((p) => p.id);
  const toast = useApp((s) => s.toast);
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('challenges');
  const ch = useQuery(me ? `ch:${ids.join()}` : null, () => listChallenges(ids));
  const pend = useQuery(me ? `pend:${ids.join()}` : null, () => listPendingGames(ids));
  const fr = useQuery(me ? `friends:${ids.join()}` : null, () => listFriendships(ids));
  const [q, setQ] = useState(''); const [em, setEm] = useState('All');
  const find = useQuery(tab === 'find' ? `find:${q}:${em}` : null, () => listPlayers({ q, emirate: em, limit: 30, order: q ? 'rating' : 'new' }));
  const [target, setTarget] = useState<Player | null>(null);

  if (!me) return <div className="page"><PageHead kicker="1v1" title="Play" accent="for rating" /><Empty title="Create a Passport to play" text="Challenges, rating and results all live on your Passport." action={<Link className="btn btn-blade" to="/">Go home</Link>} /></div>;

  const incoming = (ch.data ?? []).filter((c) => c.status === 'pending' && ids.includes(c.to.id));
  const sent = (ch.data ?? []).filter((c) => c.status === 'pending' && ids.includes(c.from.id));
  const ready = (ch.data ?? []).filter((c) => c.status === 'accepted');
  const toConfirm = (pend.data ?? []).filter((g) => g.needsMe);
  const waiting = (pend.data ?? []).filter((g) => !g.needsMe);
  const friends = (fr.data ?? []).filter((f) => f.status === 'accepted');
  const reqs = (fr.data ?? []).filter((f) => f.status === 'pending' && f.incoming);
  const guard = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); invalidate('standing:'); } catch (e) { toast((e as Error).message); } };

  return (
    <div className="page">
      <PageHead kicker="1v1 ladder" title="Play" accent="for rating" sub="Challenge anyone. Both players confirm the score, and the result moves both ratings." />
      <div className="section" style={{ overflowX: 'auto' }}>
        <Seg value={tab} onChange={setTab} label="Play sections" options={[{ v: 'challenges', l: `Challenges${incoming.length ? ` (${incoming.length})` : ''}` }, { v: 'confirm', l: `Results${toConfirm.length ? ` (${toConfirm.length})` : ''}` }, { v: 'friends', l: 'Friends' }, { v: 'find', l: 'Find players' }]} />
      </div>

      {tab === 'challenges' && (
        ch.loading ? <Loading /> : ch.error && !ch.data ? <ErrorNote msg={ch.error} retry={ch.reload} /> : (
          <div className="col" style={{ gap: 22 }}>
            {ready.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Ready to play</div><div className="col" style={{ gap: 8 }}>{ready.map((c) => { const opp = ids.includes(c.from.id) ? c.to : c.from; return (
              <div key={c.id} className="card row between"><span className="row" style={{ gap: 12 }}><Avatar name={opp.name} size={42} /><span><strong>{opp.name}</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>First to {c.firstTo} · {c.when}</span></span></span><button className="btn btn-blade btn-sm" onClick={() => nav(`/match/${c.id}`)}><Swords size={15} aria-hidden="true" />Play</button></div>); })}</div></div>}
            {incoming.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Challenged you</div><div className="col" style={{ gap: 8 }}>{incoming.map((c) => (
              <div key={c.id} className="card row between"><Link to={`/passport/${c.from.id}`} className="row" style={{ gap: 12 }}><Avatar name={c.from.name} size={42} /><span><strong>{c.from.name}</strong> <TierTag rating={c.from.rating1v1} /><br /><span className="muted" style={{ fontSize: '.8rem' }}>{c.from.rating1v1} · first to {c.firstTo}{c.message ? ` · “${c.message}”` : ''}</span></span></Link>
                <span className="row" style={{ gap: 6 }}><button className="btn btn-blade btn-sm" onClick={() => guard(() => respondChallenge(c.id, true), 'Accepted. Time to play!')}><Check size={15} aria-hidden="true" />Accept</button><button className="icon-btn" aria-label="Decline" onClick={() => guard(() => respondChallenge(c.id, false), 'Declined')}><X size={18} aria-hidden="true" /></button></span></div>))}</div></div>}
            {sent.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Waiting on them</div><div className="col" style={{ gap: 8 }}>{sent.map((c) => (
              <div key={c.id} className="card row between"><span className="row" style={{ gap: 12 }}><Avatar name={c.to.name} size={42} /><span><strong>{c.to.name}</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>Sent · first to {c.firstTo}</span></span></span><button className="btn btn-ghost btn-sm" onClick={() => guard(() => cancelChallenge(c.id), 'Challenge withdrawn')}>Withdraw</button></div>))}</div></div>}
            {!ready.length && !incoming.length && !sent.length && <Empty Icon={Swords} title="No challenges yet" text="Find a player and send the first one. Winning against a higher rating moves you the most." action={<button className="btn btn-blade" onClick={() => setTab('find')}>Find players</button>} />}
          </div>
        )
      )}

      {tab === 'confirm' && (
        pend.loading ? <Loading /> : (
          <div className="col" style={{ gap: 22 }}>
            {toConfirm.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Confirm the score</div><div className="col" style={{ gap: 8 }}>{toConfirm.map((g) => (
              <motion.div key={g.id} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <div className="row between"><span className="mono muted">{g.mode} · {g.court}</span></div>
                <div className="display" style={{ fontSize: '1.5rem', margin: '8px 0' }}>{g.home} <span className="blade-c">{g.homeScore}–{g.awayScore}</span> {g.away}</div>
                <p className="muted" style={{ fontSize: '.84rem', marginBottom: 10 }}>Only confirm if this is exactly what happened. If the score is wrong, dispute it.</p>
                <div className="row" style={{ gap: 8 }}><button className="btn btn-blade btn-sm" onClick={() => guard(() => confirmGame(g.id, true), 'Result confirmed. Ratings updated.')}><Check size={15} aria-hidden="true" />That's right</button><button className="btn btn-ghost btn-sm" onClick={() => guard(() => confirmGame(g.id, false), 'Result disputed')}>Wrong score</button></div>
              </motion.div>))}</div></div>}
            {waiting.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Waiting for the other player</div><div className="col" style={{ gap: 8 }}>{waiting.map((g) => <div key={g.id} className="card row between"><span>{g.home} {g.homeScore}–{g.awayScore} {g.away}</span><span className="tag">Pending</span></div>)}</div></div>}
            {!toConfirm.length && !waiting.length && <Empty title="Nothing to confirm" text="After a game, one player enters the score and the other confirms it. Both must agree before ratings move." />}
          </div>
        )
      )}

      {tab === 'friends' && (
        fr.loading ? <Loading /> : (
          <div className="col" style={{ gap: 22 }}>
            {reqs.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Friend requests</div><div className="col" style={{ gap: 8 }}>{reqs.map((f) => <div key={f.a + f.b} className="card row between"><Link to={`/passport/${f.other.id}`} className="row" style={{ gap: 12 }}><Avatar src={f.other.photo} name={f.other.name} size={42} /><strong>{f.other.name}</strong></Link><span className="row" style={{ gap: 6 }}><button className="btn btn-blade btn-sm" onClick={() => guard(() => acceptFriend(f.a, f.b), 'Friends')}>Accept</button><button className="icon-btn" aria-label="Decline" onClick={() => guard(() => removeFriend(f.a, f.b), 'Removed')}><X size={18} aria-hidden="true" /></button></span></div>)}</div></div>}
            {friends.length ? <div className="col" style={{ gap: 8 }}>{friends.map((f) => <div key={f.a + f.b} className="card row between"><Link to={`/passport/${f.other.id}`} className="row" style={{ gap: 12 }}><Avatar src={f.other.photo} name={f.other.name} size={42} /><span><strong>{f.other.name}</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>{f.other.rating1v1} · {f.other.emirate ?? 'UAE'}</span></span></Link><button className="btn btn-ghost btn-sm" onClick={() => setTarget(f.other)}>Challenge</button></div>)}</div>
              : !reqs.length && <Empty title="No friends yet" text="Friends see which academy you train at and which runs you join. Find players and tap Add friend on their Passport." action={<button className="btn btn-blade" onClick={() => setTab('find')}>Find players</button>} />}
          </div>
        )
      )}

      {tab === 'find' && (
        <div>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <div className="search" style={{ flex: 1, minWidth: 200 }}><Search size={18} aria-hidden="true" /><input className="input" aria-label="Search players" placeholder="Search by name or handle" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div style={{ width: 180 }}><Pick id="pl-em" label="" value={em} set={setEm} options={['All', ...emirates]} /></div>
          </div>
          <div className="col" style={{ gap: 8, marginTop: 14 }}>
            {find.loading ? <Loading rows={3} /> : (find.data ?? []).filter((p) => !ids.includes(p.id)).length === 0 ? <Empty title={q ? 'No one found' : 'No other players yet'} text={q ? 'Try a different name or clear the filter.' : 'You are early. Invite friends and teammates to create their Passports.'} /> :
              (find.data ?? []).filter((p) => !ids.includes(p.id)).map((p) => (
                <div key={p.id} className="card row between">
                  <Link to={`/passport/${p.id}`} className="row" style={{ gap: 12, minWidth: 0 }}><Avatar src={p.photo} name={p.name} size={42} /><span style={{ minWidth: 0 }}><strong className="ellipsis">{p.name}</strong><br /><span className="muted ellipsis" style={{ fontSize: '.8rem' }}>{p.rating1v1} · {p.emirate ?? 'UAE'} · {p.age}y <Provisional games={p.games} /></span></span></Link>
                  <span className="row" style={{ gap: 6 }}><button className="icon-btn" aria-label={`Add ${p.name} as a friend`} onClick={() => guard(() => requestFriend(me.id, p.id), 'Friend request sent')}><UserPlus size={18} aria-hidden="true" /></button><button className="btn btn-blade btn-sm" onClick={() => setTarget(p)}>Challenge</button></span>
                </div>))}
          </div>
        </div>
      )}
      <ChallengeSheet target={target} onClose={() => setTarget(null)} from={me.id} />
    </div>
  );
}

function ChallengeSheet({ target, onClose, from }: { target: Player | null; onClose: () => void; from: string }) {
  const toast = useApp((s) => s.toast);
  const courts = useQuery(target ? 'courts' : null, listCourts);
  const [court, setCourt] = useState(''); const [firstTo, setFirstTo] = useState('11'); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  return (
    <Sheet open={!!target} onClose={onClose} label="Send challenge">
      {target && <>
        <h2 className="display h2">Challenge {target.name.split(' ')[0]}</h2>
        <form className="col" style={{ gap: 12, marginTop: 14 }} onSubmit={async (e) => { e.preventDefault(); try { await sendChallenge({ from, to: target.id, courtId: court || undefined, firstTo: Number(firstTo), message: msg }); toast('Challenge sent'); onClose(); } catch (x) { setErr((x as Error).message); } }}>
          <Pick id="ch-to" label="Play to" value={firstTo} set={setFirstTo} options={['7', '11', '15', '21']} />
          <div className="field"><label htmlFor="ch-ct">Court (optional)</label><select id="ch-ct" className="input" value={court} onChange={(e) => setCourt(e.target.value)}><option value="">We'll agree in chat</option>{(courts.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="field"><label htmlFor="ch-m">Message (optional)</label><input id="ch-m" className="input" maxLength={120} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Tonight at 8?" /></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-blade btn-block" type="submit"><Swords size={16} aria-hidden="true" />Send challenge</button>
        </form>
      </>}
    </Sheet>
  );
}
