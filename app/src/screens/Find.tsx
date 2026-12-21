import { AnimatePresence, motion } from 'motion/react';
import { Building, Check, Clock, GraduationCap, Search, Sparkles, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Player } from '../data/types';
import { listAcademies, listCoaches, listPlayers, myFollowMap, setFollow, suggestPlayers } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { invalidate, useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import { tap } from '../lib/native';
import { Avatar, Empty, Loading, PageHead, Seg, TierTag } from '../components/ui';

const EMIRATES = ['All', 'Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'];
const POS = ['All', 'PG', 'SG', 'SF', 'PF', 'C'];
const first = (n: string) => n.split(' ')[0];

/* Small Follow button for lists. Knows the state from one shared lookup, updates instantly. */
export function FollowChip({ p }: { p: Player }) {
  const { userId, players } = useMe();
  const toast = useApp((s) => s.toast);
  const map = useQuery(userId ? `fmap:${userId}` : null, () => myFollowMap(userId!));
  const [local, setLocal] = useState<null | 'none' | 'pending'>(null);
  if (!userId || players.some((m) => m.id === p.id)) return null;
  const st = local ?? (map.data?.[p.id] ?? 'none');
  const go = async () => {
    void tap();
    const next = st === 'none';
    setLocal(next ? 'pending' : 'none');
    try {
      await setFollow(userId, { kind: 'player', id: p.id }, next);
      toast(next ? `Request sent to ${first(p.name)}` : st === 'pending' ? 'Request cancelled' : `Unfollowed ${first(p.name)}`);
      invalidate('fmap:'); invalidate('fstate:'); invalidate('followcounts'); invalidate('follows');
    } catch (e) { setLocal(null); toast((e as Error).message); }
  };
  const label = st === 'accepted' ? 'Following' : st === 'pending' ? 'Requested' : 'Follow';
  const Icon = st === 'accepted' ? Check : st === 'pending' ? Clock : UserPlus;
  return (
    <motion.button whileTap={{ scale: 0.92 }} onClick={go} aria-pressed={st !== 'none'} aria-label={`${label}: ${p.name}`}
      className={`btn btn-sm ${st === 'none' ? 'btn-blade' : 'btn-chrome'}`} style={{ minWidth: 112 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={label} className="row" style={{ gap: 6 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
          <Icon size={14} aria-hidden="true" />{label}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

function PlayerRow({ p, reason, i }: { p: Player; reason?: string; i: number }) {
  return (
    <motion.li layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }} className="card hover find-row">
      <Link to={`/passport/${p.id}`} className="row grow" style={{ gap: 12, minWidth: 0 }}>
        <Avatar src={p.photo} name={p.name} size={48} />
        <span style={{ minWidth: 0 }}>
          <strong className="ellipsis" style={{ display: 'block' }}>{p.name}</strong>
          <span className="muted ellipsis" style={{ display: 'block', fontSize: '.82rem' }}><bdi>{p.handle}</bdi> · {[p.position, p.emirate].filter(Boolean).join(' · ')}</span>
          {reason && <span className="find-reason"><Sparkles size={11} aria-hidden="true" />{reason}</span>}
        </span>
      </Link>
      <span className="col" style={{ alignItems: 'flex-end', gap: 6 }}>
        <span className="row" style={{ gap: 6 }}><span className="tnum" style={{ fontWeight: 700 }}>{p.rating1v1}</span><span className="hide-phone"><TierTag rating={p.rating1v1} /></span></span>
        <FollowChip p={p} />
      </span>
    </motion.li>
  );
}

/* Swipeable cards at the top: who to follow */
function SuggestCard({ p, reason, i, onHide }: { p: Player; reason: string; i: number; onHide: () => void }) {
  return (
    <motion.li layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.18 } }} transition={{ delay: Math.min(i, 8) * 0.04, type: 'spring', stiffness: 300, damping: 26 }} className="card suggest-card">
      <button className="suggest-x" aria-label={`Hide ${p.name}`} onClick={onHide}><X size={14} aria-hidden="true" /></button>
      <Link to={`/passport/${p.id}`} className="col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <Avatar src={p.photo} name={p.name} size={68} ring />
        <strong className="ellipsis" style={{ maxWidth: '100%' }}>{p.name}</strong>
        <span className="muted" style={{ fontSize: '.78rem' }}>{[p.position, p.emirate].filter(Boolean).join(' · ')} · <span className="tnum">{p.rating1v1}</span></span>
        <span className="find-reason" style={{ justifyContent: 'center' }}><Sparkles size={11} aria-hidden="true" />{reason}</span>
      </Link>
      <FollowChip p={p} />
    </motion.li>
  );
}

export function SuggestStrip({ max = 12, title = 'People to follow' }: { max?: number; title?: string }) {
  const { userId, players } = useMe();
  const myP = useMyPlayer();
  const q = useQuery(userId ? `suggest:${userId}` : null, () => suggestPlayers(max, players.map((p) => p.id), myP?.emirate));
  const [hidden, setHidden] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('tbr-hide-sugg') ?? '[]'); } catch { return []; } });
  const hide = (id: string) => { const n = [...hidden, id]; setHidden(n); try { localStorage.setItem('tbr-hide-sugg', JSON.stringify(n.slice(-200))); } catch { /* ignore */ } };
  const list = (q.data ?? []).filter((s) => !hidden.includes(s.player.id));
  if (!userId || (!q.loading && !list.length)) return null;
  return (
    <section className="section">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <h2 className="display h3">{title}</h2>
        <Link to="/find" className="link-more">See all</Link>
      </div>
      {q.loading ? <Loading rows={1} /> : (
        <ul className="suggest-strip" data-no-pull>
          <AnimatePresence>{list.map((s, i) => <SuggestCard key={s.player.id} p={s.player} reason={s.reason} i={i} onHide={() => hide(s.player.id)} />)}</AnimatePresence>
        </ul>
      )}
    </section>
  );
}

export default function Find() {
  const { userId, players } = useMe();
  const myP = useMyPlayer();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [kind, setKind] = useState<'players' | 'coaches' | 'academies'>('players');
  const [emirate, setEmirate] = useState('All');
  const [pos, setPos] = useState('All');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim()), 250); return () => clearTimeout(t); }, [text]);
  useEffect(() => { if (matchMedia('(pointer: fine)').matches) input.current?.focus(); }, []);
  const browsing = !term && emirate === 'All' && pos === 'All';

  const sugg = useQuery(userId && kind === 'players' ? `suggest:${userId}:all` : null, () => suggestPlayers(40, players.map((p) => p.id), myP?.emirate));
  const found = useQuery(kind === 'players' && !browsing ? `find:${term}:${emirate}:${pos}` : null, () => listPlayers({ q: term || undefined, emirate, position: pos, limit: 60 }));
  const coaches = useQuery(kind === 'coaches' ? 'coaches' : null, listCoaches);
  const academies = useQuery(kind === 'academies' ? 'academies' : null, listAcademies);
  const t = term.toLowerCase();
  const cList = useMemo(() => (coaches.data ?? []).filter((c) => !t || `${c.name} ${c.emirate ?? ''} ${(c.specialty ?? []).join(' ')}`.toLowerCase().includes(t)), [coaches.data, t]);
  const aList = useMemo(() => (academies.data ?? []).filter((a) => !t || `${a.name} ${a.emirate ?? ''}`.toLowerCase().includes(t)), [academies.data, t]);

  return (
    <div className="page">
      <PageHead kicker="Connect" title="Find" accent="players" sub="Search anyone by name or @handle, or start with people we think you'll want to follow." />
      <div className="find-search" role="search">
        <Search size={18} aria-hidden="true" className="muted" />
        <input ref={input} type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search names or @handles" aria-label="Search players, coaches and academies" enterKeyHint="search" autoComplete="off" />
        {text && <button className="icon-btn" aria-label="Clear search" onClick={() => { setText(''); input.current?.focus(); }}><X size={16} aria-hidden="true" /></button>}
      </div>
      <div className="row wrap-row" style={{ gap: 8, margin: '14px 0 6px' }}>
        <Seg value={kind} onChange={(v) => setKind(v as typeof kind)} options={[{ v: 'players', l: 'Players' }, { v: 'coaches', l: 'Coaches' }, { v: 'academies', l: 'Academies' }]} label="What to find" />
      </div>
      {kind === 'players' && (
        <div className="find-filters" data-no-pull>
          <select aria-label="Emirate" value={emirate} onChange={(e) => setEmirate(e.target.value)} className="chip-select">{EMIRATES.map((e) => <option key={e} value={e}>{e === 'All' ? 'All emirates' : e}</option>)}</select>
          {POS.map((p) => <button key={p} className={`chip${pos === p ? ' on' : ''}`} aria-pressed={pos === p} onClick={() => setPos(p)}>{p === 'All' ? 'Any position' : p}</button>)}
        </div>
      )}

      {kind === 'players' && browsing && (
        <section className="section">
          <h2 className="display h3" style={{ marginBottom: 10 }}><Sparkles size={18} aria-hidden="true" style={{ verticalAlign: '-2px', marginInlineEnd: 6, color: 'var(--blade)' }} />Suggested for you</h2>
          {!userId ? <Empty Icon={Users} title="Sign in to get suggestions" text="We suggest players from your emirate, your academy and the people you follow." />
            : sugg.loading ? <Loading rows={4} />
            : (sugg.data ?? []).length === 0 ? <Empty Icon={Users} title="No players to suggest yet" text="As more players join TBR, the people near you and your level show up here. Try searching by name." />
            : <ul className="col" style={{ gap: 8 }}>{(sugg.data ?? []).map((s, i) => <PlayerRow key={s.player.id} p={s.player} reason={s.reason} i={i} />)}</ul>}
        </section>
      )}
      {kind === 'players' && !browsing && (
        <section className="section">
          {found.loading ? <Loading rows={4} label="Searching" />
            : (found.data ?? []).length === 0 ? <Empty Icon={Search} title={`No players match${term ? ` "${term}"` : ''}`} text="Check the spelling, try a first name only, or clear the filters." />
            : <><p className="muted" aria-live="polite" style={{ fontSize: '.82rem', marginBottom: 8 }}>{found.data!.length} player{found.data!.length === 1 ? '' : 's'}</p>
              <ul className="col" style={{ gap: 8 }}>{found.data!.map((p, i) => <PlayerRow key={p.id} p={p} i={i} />)}</ul></>}
        </section>
      )}
      {kind === 'coaches' && (
        <section className="section">
          {coaches.loading ? <Loading rows={3} /> : cList.length === 0 ? <Empty Icon={GraduationCap} title="No coaches found" text="Try another name or emirate." /> : (
            <ul className="col" style={{ gap: 8 }}>{cList.map((c, i) => (
              <motion.li key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }}>
                <Link to={`/coaches/${c.id}`} className="card hover find-row"><span className="row grow" style={{ gap: 12, minWidth: 0 }}><Avatar src={c.photo} name={c.name} size={48} /><span style={{ minWidth: 0 }}><strong className="ellipsis" style={{ display: 'block' }}>{c.name}</strong><span className="muted ellipsis" style={{ display: 'block', fontSize: '.82rem' }}>{[c.emirate, (c.specialty ?? []).slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</span></span></span></Link>
              </motion.li>))}</ul>)}
        </section>
      )}
      {kind === 'academies' && (
        <section className="section">
          {academies.loading ? <Loading rows={3} /> : aList.length === 0 ? <Empty Icon={Building} title="No academies found" text="Try another name or emirate." /> : (
            <ul className="col" style={{ gap: 8 }}>{aList.map((a, i) => (
              <motion.li key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }}>
                <Link to={`/academies/${a.id}`} className="card hover find-row"><span className="row grow" style={{ gap: 12, minWidth: 0 }}><Avatar src={a.photo} name={a.name} size={48} /><span style={{ minWidth: 0 }}><strong className="ellipsis" style={{ display: 'block' }}>{a.name}</strong><span className="muted ellipsis" style={{ display: 'block', fontSize: '.82rem' }}>{a.emirate}</span></span></span></Link>
              </motion.li>))}</ul>)}
        </section>
      )}
    </div>
  );
}
