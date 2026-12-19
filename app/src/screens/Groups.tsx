import { Check, Clock, MapPin, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, Chips, Pick, Text } from '../components/forms';
import { Empty, ErrorNote, Loading, PageHead, Sheet } from '../components/ui';
import { GROUP_KINDS, RUN_LEVELS } from '../data/content';
import type { Group } from '../data/types';
import { createGroup, deleteGroup, friendly, joinGroup, leaveGroup, listCourts, listGroups } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { useFriends } from '../components/social';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

export default function Groups() {
  const { coach, role, players } = useMe();
  const me = useMyPlayer();
  const friends = useFriends();
  const toast = useApp((s) => s.toast);
  const gq = useQuery('groups', listGroups), cq = useQuery('courts', listCourts);
  const [open, setOpen] = useState(false); const [kind, setKind] = useState('All');
  const myIds = players.map((p) => p.id);
  const list = (gq.data ?? []).filter((g) => kind === 'All' || g.kind === kind);
  const guard = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); } catch (e) { toast(friendly((e as Error).message)); } };
  return (
    <div className="page">
      <PageHead kicker="Hoop groups" title="Small groups." accent="Real coaching." sub="Coaches run clinics, 1v1 labs and open runs. Join one with friends, or start your own." right={coach && role === 'coach' ? <button className="btn btn-blade btn-sm" onClick={() => setOpen(true)}><Plus size={15} aria-hidden="true" />New group</button> : undefined} />
      <div className="chips" style={{ marginTop: 14 }}>{['All', ...GROUP_KINDS].map((k) => <button key={k} className={`chip${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>
      <div style={{ marginTop: 16 }}>
        {gq.loading ? <Loading /> : gq.error && !gq.data ? <ErrorNote msg={gq.error} retry={gq.reload} /> : list.length === 0 ? (
          <Empty Icon={Users} title="No groups yet" text={coach ? 'Start the first one: a shooting clinic, a small group or an open run with you.' : 'Coaches post their groups here. Follow coaches to hear first.'} action={coach && role === 'coach' ? <button className="btn btn-blade" onClick={() => setOpen(true)}>Start a group</button> : <Link className="btn btn-ghost" to="/coaches">Browse coaches</Link>} />
        ) : (
          <div className="grid md-g2" style={{ gap: 14 }}>
            {list.map((g) => <GroupCard key={g.id} g={g} myIds={myIds} me={me?.id} isOwner={coach?.id === g.coachId} courtName={(cq.data ?? []).find((c) => c.id === g.courtId)?.name} friendsIn={friends.filter((f) => g.members.includes(f.id))} guard={guard} />)}
          </div>
        )}
      </div>
      {coach && <NewGroup open={open} onClose={() => setOpen(false)} coachId={coach.id} courts={(cq.data ?? []).map((c) => ({ id: c.id, name: c.name }))} />}
    </div>
  );
}

function GroupCard({ g, myIds, me, isOwner, courtName, friendsIn, guard }: { g: Group; myIds: string[]; me?: string; isOwner: boolean; courtName?: string; friendsIn: { id: string; name: string }[]; guard: (fn: () => Promise<unknown>, ok: string) => Promise<void> }) {
  const mine = g.members.find((m) => myIds.includes(m));
  const full = g.members.length >= g.spots;
  return (
    <div className="card">
      <div className="row between"><span className="tag blade">{g.kind}</span><span className="tag">{g.level}</span></div>
      <h2 className="display h3" style={{ margin: '10px 0 4px' }}>{g.title}</h2>
      <Link to={`/coaches/${g.coachId}`} className="muted" style={{ fontSize: '.84rem' }}>with {g.coachName}</Link>
      {g.blurb && <p style={{ margin: '10px 0', fontSize: '.9rem' }}>{g.blurb}</p>}
      <div className="muted" style={{ fontSize: '.82rem', display: 'grid', gap: 4 }}>
        <span><Clock size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {g.whenLabel}</span>
        {courtName && <span><MapPin size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {courtName}</span>}
        <span><Users size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {g.members.length}/{g.spots} joined{friendsIn.length > 0 && <> · <strong style={{ color: 'var(--chrome)' }}>{friendsIn.slice(0, 2).map((f) => f.name.split(' ')[0]).join(', ')} {friendsIn.length > 2 ? `+${friendsIn.length - 2} ` : ''}going</strong></>}</span>
      </div>
      <div className="row between" style={{ marginTop: 14 }}>
        <div className="display tnum" style={{ fontSize: '1.2rem' }}>{g.price ? `AED ${g.price}` : 'Free'}{g.price > 0 && <span className="mono muted" style={{ fontSize: '.6rem' }}> · PAY THE COACH</span>}</div>
        {isOwner ? <button className="btn btn-ghost btn-sm" onClick={() => guard(() => deleteGroup(g.id), 'Group removed')}><Trash2 size={14} aria-hidden="true" />Remove</button>
          : <button className={`btn btn-sm ${mine ? 'btn-chrome' : 'btn-blade'}`} disabled={!me || (!mine && full)} onClick={() => guard(() => (mine ? leaveGroup(g.id, mine) : joinGroup(g.id, me!)), mine ? 'You left the group' : 'You’re in')}>{mine ? <><Check size={14} aria-hidden="true" />Joined</> : full ? 'Full' : 'Join'}</button>}
      </div>
    </div>
  );
}

function NewGroup({ open, onClose, coachId, courts }: { open: boolean; onClose: () => void; coachId: string; courts: { id: string; name: string }[] }) {
  const toast = useApp((s) => s.toast);
  const [f, setF] = useState({ title: '', when: '', price: '', spots: '8', blurb: '', court: '' }); const [kind, setKind] = useState(GROUP_KINDS[0]); const [level, setLevel] = useState('Open'); const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label="New group">
      <h2 className="display h2" style={{ marginBottom: 14 }}>Start a group</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!f.title.trim()) return setErr('Give it a title.'); if (!f.when.trim()) return setErr('When does it run?'); const spots = Number(f.spots); if (!spots || spots < 2 || spots > 40) return setErr('Spots must be 2–40.'); try { await createGroup({ coachId, title: f.title, kind, courtId: f.court || undefined, whenLabel: f.when, price: Number(f.price) || 0, spots, level, blurb: f.blurb }); toast('Group posted'); onClose(); setF({ title: '', when: '', price: '', spots: '8', blurb: '', court: '' }); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Text id="gr-t" label="Title" value={f.title} set={(v) => setF({ ...f, title: v })} maxLength={60} placeholder="Tuesday shooting lab" required />
        <Pick id="gr-k" label="Type" value={kind} set={setKind} options={GROUP_KINDS} />
        <Text id="gr-w" label="When" value={f.when} set={(v) => setF({ ...f, when: v })} placeholder="Tue and Thu, 18:00" required />
        <div className="field"><label htmlFor="gr-c">Court (optional)</label><select id="gr-c" className="input" value={f.court} onChange={(e) => setF({ ...f, court: e.target.value })}><option value="">Not set</option>{courts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="grid g2" style={{ gap: 12 }}><Text id="gr-p" label="Price (AED)" value={f.price} set={(v) => setF({ ...f, price: v })} inputMode="numeric" placeholder="Free" /><Text id="gr-s" label="Spots" value={f.spots} set={(v) => setF({ ...f, spots: v })} inputMode="numeric" /></div>
        <Chips label="Level" options={RUN_LEVELS} value={[level]} set={(v) => v.length && setLevel(v[v.length - 1])} />
        <Area id="gr-b" label="What's it about?" value={f.blurb} set={(v) => setF({ ...f, blurb: v })} maxLength={240} />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Post group</button>
      </form>
    </Sheet>
  );
}
