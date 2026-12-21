import { AnimatePresence, motion } from 'motion/react';
import { Check, Clock, UserCheck, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { acceptFollow, followLists, followState, myFollowActivity, removeFollower, setFollow } from '../lib/api';
import type { FollowActivity } from '../lib/api';
import { useMe } from '../lib/me';
import { invalidate, useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import { tap } from '../lib/native';
import { Avatar, Loading, Sheet } from './ui';

const refresh = () => { invalidate('fstate:'); invalidate('flists:'); invalidate('followact'); invalidate('follows'); invalidate('followcounts'); invalidate('posts'); };
const first = (n: string) => n.split(' ')[0];

/* Follow / Requested / Following / Follow back, like Instagram */
export function FollowButton({ pid, name }: { pid: string; name: string }) {
  const userId = useMe((s) => s.userId);
  const toast = useApp((s) => s.toast);
  const st = useQuery(userId ? `fstate:${pid}` : null, () => followState(pid));
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (!userId || !st.data) return null;
  const { mine, theyFollowMe } = st.data;
  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true); void tap();
    try { await fn(); toast(msg); refresh(); } catch (e) { toast((e as Error).message); } finally { setBusy(false); setConfirm(false); }
  };
  const label = mine === 'accepted' ? 'Following' : mine === 'pending' ? 'Requested' : theyFollowMe ? 'Follow back' : 'Follow';
  const Icon = mine === 'accepted' ? UserCheck : mine === 'pending' ? Clock : UserPlus;
  return (
    <>
      <motion.button layout className={`btn ${mine === 'none' ? 'btn-blade' : 'btn-chrome'}`} disabled={busy} aria-pressed={mine !== 'none'}
        onClick={() => mine === 'none'
          ? run(() => setFollow(userId, { kind: 'player', id: pid }, true), `Follow request sent to ${first(name)}`)
          : setConfirm(true)}>
        {mine === 'none' && <span className="shine" />}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={label} className="row" style={{ gap: 8 }} initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }} transition={{ duration: 0.22 }}>
            <Icon size={16} aria-hidden="true" />{label}
          </motion.span>
        </AnimatePresence>
      </motion.button>
      <Sheet open={confirm} onClose={() => setConfirm(false)} label={mine === 'pending' ? 'Cancel request' : 'Unfollow'}>
        <h2 className="display h3">{mine === 'pending' ? `Cancel your request to ${first(name)}?` : `Unfollow ${first(name)}?`}</h2>
        <p className="muted" style={{ margin: '8px 0 16px' }}>{mine === 'pending' ? 'They will not see your request any more.' : 'You will stop seeing their games, highlights and details until they accept you again.'}</p>
        <div className="row wrap-row">
          <button className="btn btn-blade" disabled={busy} onClick={() => run(() => setFollow(userId, { kind: 'player', id: pid }, false), mine === 'pending' ? 'Request cancelled' : `Unfollowed ${first(name)}`)}>{mine === 'pending' ? 'Cancel request' : 'Unfollow'}</button>
          <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Keep</button>
        </div>
      </Sheet>
    </>
  );
}

/* Followers / Following counts that open the lists */
export function FollowCounts({ pid, games, isMine }: { pid: string; games: number; isMine: boolean }) {
  const userId = useMe((s) => s.userId);
  const st = useQuery(userId ? `fstate:${pid}` : null, () => followState(pid));
  const [open, setOpen] = useState<null | 'followers' | 'following'>(null);
  const f = st.data?.followers ?? 0, g = st.data?.following ?? 0;
  const Stat = ({ n, l, onClick }: { n: number; l: string; onClick?: () => void }) => (
    <motion.button whileTap={{ scale: 0.94 }} className="stat-btn" onClick={onClick} disabled={!onClick}>
      <strong className="tnum">{n}</strong><span className="muted">{l}</span>
    </motion.button>
  );
  return (
    <>
      <div className="row" style={{ gap: 6, marginTop: 10 }}>
        <Stat n={f} l={f === 1 ? 'follower' : 'followers'} onClick={st.data ? () => setOpen('followers') : undefined} />
        <Stat n={g} l="following" onClick={st.data ? () => setOpen('following') : undefined} />
        <Stat n={games} l="games" />
      </div>
      <FollowListSheet pid={pid} open={open} onClose={() => setOpen(null)} isMine={isMine} />
    </>
  );
}

function FollowListSheet({ pid, open, onClose, isMine }: { pid: string; open: null | 'followers' | 'following'; onClose: () => void; isMine: boolean }) {
  const q = useQuery(open ? `flists:${pid}` : null, () => followLists(pid));
  const nav = useNavigate();
  const toast = useApp((s) => s.toast);
  const go = (to: string) => { onClose(); nav(to); };
  const list = open === 'followers' ? (q.data?.followers ?? []) : (q.data?.following ?? []);
  return (
    <Sheet open={!!open} onClose={onClose} label={open === 'followers' ? 'Followers' : 'Following'}>
      <h2 className="display h3" style={{ marginBottom: 12 }}>{open === 'followers' ? 'Followers' : 'Following'}</h2>
      {q.loading ? <Loading rows={3} /> : list.length === 0 ? <p className="muted">{open === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</p> : (
        <ul className="col" style={{ gap: 4 }}>
          {list.map((x, i) => {
            const to = 'kind' in x ? (x.kind === 'player' ? `/passport/${x.id}` : x.kind === 'coach' ? `/coaches/${x.id}` : `/academies/${x.id}`) : x.playerId ? `/passport/${x.playerId}` : null;
            return (
              <motion.li key={i} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.035 }} className="list-row">
                <button className="row grow" style={{ gap: 12, textAlign: 'start', minWidth: 0 }} disabled={!to} onClick={() => to && go(to)}>
                  <Avatar src={x.photo} name={x.name} size={42} /><span className="ellipsis" style={{ fontWeight: 600 }}>{x.name}</span>
                </button>
                {open === 'followers' && isMine && 'followerId' in x && <button className="btn btn-ghost btn-sm" onClick={async () => { try { await removeFollower(x.followerId, pid); toast(`Removed ${first(x.name)}`); refresh(); } catch (e) { toast((e as Error).message); } }}>Remove</button>}
              </motion.li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}

/* The bell's follow section: requests to accept, plus who accepted you and who started following you */
export function FollowBell({ act, onGo }: { act: FollowActivity; onGo: (to: string) => void }) {
  const userId = useMe((s) => s.userId);
  const toast = useApp((s) => s.toast);
  const [done, setDone] = useState<Record<string, 'accepted' | 'declined' | 'back'>>({});
  const [kept, setKept] = useState<FollowActivity['requests']>([]); // answered requests stay on screen so you can follow back
  const key = (r: { followerId: string; playerId: string }) => `${r.followerId}:${r.playerId}`;
  const requests = [...act.requests, ...kept.filter((k) => !act.requests.some((r) => key(r) === key(k)))];
  const newFollowers = act.newFollowers.filter((n) => !kept.some((k) => k.followerId === n.followerId));
  if (!requests.length && !act.accepted.length && !newFollowers.length) return null;
  const act1 = async (r: FollowActivity['requests'][number], ok: boolean) => {
    void tap();
    try {
      if (ok) await acceptFollow(r.followerId, r.playerId); else await removeFollower(r.followerId, r.playerId);
      setKept((k) => [...k, r]);
      setDone((d) => ({ ...d, [key(r)]: ok ? 'accepted' : 'declined' }));
      invalidate('fstate:'); invalidate('flists:'); invalidate('followcounts');
    } catch (e) { toast((e as Error).message); }
  };
  const back = async (r: FollowActivity['requests'][number]) => {
    if (!userId || !r.from.playerId) return;
    try { await setFollow(userId, { kind: 'player', id: r.from.playerId }, true); setDone((d) => ({ ...d, [key(r)]: 'back' })); toast(`Follow request sent to ${first(r.from.name)}`); refresh(); }
    catch (e) { toast((e as Error).message); }
  };
  return (
    <>
      {requests.length > 0 && <div className="bell-head">Follow requests</div>}
      <ul>
        <AnimatePresence initial={false}>
          {requests.map((r) => {
            const d = done[key(r)];
            return (
              <motion.li key={key(r)} layout exit={{ opacity: 0, height: 0 }} className="list-row" style={{ gap: 12 }}>
                <button onClick={() => r.from.playerId && onGo(`/passport/${r.from.playerId}`)} aria-label={`Open ${r.from.name}`}><Avatar src={r.from.photo} name={r.from.name} size={44} /></button>
                <span className="grow" style={{ minWidth: 0 }}>
                  <strong className="ellipsis" style={{ display: 'block' }}>{r.from.name}</strong>
                  <span className="muted" style={{ fontSize: '.82rem' }}>{d === 'accepted' || d === 'back' ? 'Now follows you' : d === 'declined' ? 'Request removed' : `wants to follow ${first(r.forName)}`}</span>
                </span>
                <AnimatePresence mode="popLayout" initial={false}>
                  {!d && <motion.span key="ask" className="row" style={{ gap: 6 }} exit={{ opacity: 0, scale: 0.8 }}>
                    <button className="btn btn-blade btn-sm" onClick={() => act1(r, true)}><Check size={14} aria-hidden="true" />Accept</button>
                    <button className="icon-btn" aria-label={`Decline ${r.from.name}`} onClick={() => act1(r, false)}><X size={16} aria-hidden="true" /></button>
                  </motion.span>}
                  {d === 'accepted' && r.from.playerId && <motion.span key="back" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                    <button className="btn btn-chrome btn-sm" onClick={() => back(r)}><UserPlus size={14} aria-hidden="true" />Follow back</button>
                  </motion.span>}
                  {d === 'back' && <motion.span key="sent" className="muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ fontSize: '.8rem' }}>Requested</motion.span>}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {(act.accepted.length > 0 || newFollowers.length > 0) && <div className="bell-head">Follows</div>}
      <ul>
        {act.accepted.map((a) => (
          <li key={`a:${a.playerId}`}><button className="list-row" style={{ width: '100%', textAlign: 'start', gap: 12 }} onClick={() => onGo(`/passport/${a.playerId}`)}>
            <Avatar src={a.photo} name={a.name} size={40} /><span className="grow"><strong>{a.name}</strong> accepted your follow request</span>
          </button></li>
        ))}
        {newFollowers.map((a) => (
          <li key={`n:${a.followerId}`}><button className="list-row" style={{ width: '100%', textAlign: 'start', gap: 12 }} onClick={() => a.playerId && onGo(`/passport/${a.playerId}`)}>
            <Avatar src={a.photo} name={a.name} size={40} /><span className="grow"><strong>{a.name}</strong> started following you</span>
          </button></li>
        ))}
      </ul>
    </>
  );
}

/* Shown in place of a Passport's details for people who do not follow the player yet */
export function FollowLock({ pid, name }: { pid: string; name: string }) {
  return (
    <div className="lock-card card">
      <div className="lock-blur" aria-hidden="true">
        <div className="skel" style={{ height: 22, width: '60%' }} /><div className="skel" style={{ height: 14, width: '90%', marginTop: 12 }} /><div className="skel" style={{ height: 14, width: '75%', marginTop: 8 }} /><div className="skel" style={{ height: 120, marginTop: 16 }} />
      </div>
      <div className="lock-over">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="lock-icon"><UserPlus size={24} aria-hidden="true" /></motion.div>
        <h3 className="display h3" style={{ marginTop: 12 }}>Follow {first(name)} to see more</h3>
        <p className="muted" style={{ margin: '6px auto 14px', maxWidth: 340 }}>Games, skill scores, coach evaluations, tests and their journey open up once {first(name)} accepts your request.</p>
        <FollowButton pid={pid} name={name} />
        <p className="muted" style={{ fontSize: '.75rem', marginTop: 12 }}>Rating and rankings stay public. <Link to="/rankings">See rankings</Link></p>
      </div>
    </div>
  );
}

export const useFollowActivity = (on: boolean) => useQuery(on ? 'followact' : null, myFollowActivity, { every: 30000 });
