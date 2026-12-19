import { motion } from 'motion/react';
import { Check, Clock, MapPin, Plus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { COURTS, coach, court } from '../data/mock';
import { coachIdentity, friendsIn, type Group } from '../data/social';
import { checkout } from '../lib/integrations';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, PageHead, Sheet } from '../components/ui';
import { FriendStack } from '../components/social';

const KINDS: Group['kind'][] = ['Shooting clinic', 'Small group', '1v1 lab', 'Open run with coach', 'Conditioning', 'Fundamentals', 'Film + court'];

export default function Groups() {
  const { groups, joinedGroups, joinGroup, friends, role, createGroup, toast, pushNotification } = useApp();
  const [sp] = useSearchParams();
  const [kind, setKind] = useState<'All' | Group['kind']>('All');
  const [open, setOpen] = useState<Group | null>(() => groups.find((g) => g.id === sp.get('g')) ?? null);
  const [host, setHost] = useState(false);
  const [busy, setBusy] = useState(false);
  const isCoach = role === 'coach';
  const list = useMemo(() => groups.filter((g) => kind === 'All' || g.kind === kind).sort((a, b) => friendsIn(b, friends).length - friendsIn(a, friends).length), [groups, kind, friends]);
  const mine = groups.filter((g) => g.coachId === coachIdentity || g.mine);

  async function join(g: Group) {
    setBusy(true);
    const r = await checkout({ amountAed: g.price, description: g.title, payee: coach(g.coachId)?.name ?? 'Coach', kind: 'coach' });
    joinGroup(g.id); setBusy(false); setOpen(null);
    pushNotification({ kind: 'booking', text: `You’re in: ${g.title}, ${g.when}. Ref ${r.reference}`, to: '/groups' });
    toast(`You’re in. ${friendsIn(g, friends).length ? 'Your friends will see you’re going.' : 'Bring a friend.'}`);
  }

  return (
    <div className="page">
      <PageHead kicker="Hoop groups" title="Train with a coach." accent="Bring your friends." sub="Coaches run small groups, clinics and open runs. Pay in the app, see who’s going, and every session lands on your Passport." right={<div className="row" style={{ gap: 10 }}><DemoFlag />{isCoach && <button className="btn btn-blade btn-sm" onClick={() => setHost(true)}><span className="shine" /><Plus size={15} aria-hidden="true" />Host a group</button>}</div>} />

      {isCoach && (
        <section className="section card" style={{ background: 'linear-gradient(120deg, rgba(227,24,44,.14), var(--pitch) 60%)' }}>
          <div className="mono blade-c">Your groups · recruiting</div>
          {mine.length === 0 ? <p className="muted" style={{ marginTop: 8 }}>Host your first group. It shows in the Scene and to players near the court.</p> : mine.map((g) => (
            <div key={g.id} className="list-row"><div className="grow"><strong>{g.title}</strong><div className="muted" style={{ fontSize: '.8rem' }}>{g.when} · {court(g.courtId)?.name}</div></div><span className="tnum"><strong>{g.attendees.length}</strong>/{g.spots} in</span><span className="muted" style={{ fontSize: '.8rem' }}>AED {g.attendees.length * g.price}</span></div>
          ))}
        </section>
      )}

      <div className="chips section" role="group" aria-label="Group type">{(['All', ...KINDS] as const).map((k) => <button key={k} className={`chip${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>

      <div className="grid md-g2" style={{ gap: 16 }}>
        {list.map((g, i) => {
          const c = coach(g.coachId); const ct = court(g.courtId);
          const f = friendsIn(g, friends);
          const joined = joinedGroups.includes(g.id);
          const left = g.spots - g.attendees.length;
          return (
            <motion.article key={g.id} className="card" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 4) * 0.05 }} style={open?.id === g.id ? { borderColor: 'var(--blade-hot)' } : undefined}>
              <div className="row between"><span className="tag blade">{g.kind}</span><span className="tag">{g.level}</span></div>
              <h2 className="display h3" style={{ margin: '12px 0 4px' }}>{g.title}</h2>
              <Link to={c ? `/coaches/${c.id}` : '/coaches'} className="row" style={{ gap: 8 }}><Avatar name={c?.name ?? 'C'} size={28} /><span className="muted">{c?.name}{c?.verified && ' · verified'}</span></Link>
              <p className="muted" style={{ margin: '10px 0', fontSize: '.9rem' }}>{g.blurb}</p>
              <div className="row wrap-row" style={{ gap: 14, fontSize: '.82rem' }}><span><Clock size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {g.when}</span><span><MapPin size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {ct?.name}</span></div>
              <div style={{ marginTop: 12, minHeight: 28 }}>{f.length > 0 ? <FriendStack ids={f} suffix="going" /> : <span className="muted" style={{ fontSize: '.8rem' }}><Users size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> {g.attendees.length} going</span>}</div>
              <div className="row between" style={{ marginTop: 14 }}>
                <span><strong className="display" style={{ fontSize: '1.4rem' }}>AED {g.price}</strong> <span className="mono muted">{left > 0 ? `${left} spots left` : 'Full'}</span></span>
                {joined ? <span className="tag win"><Check size={12} aria-hidden="true" />You’re in</span> : <button className="btn btn-blade btn-sm" disabled={left <= 0 || isCoach} onClick={() => setOpen(g)}><span className="shine" />Join</button>}
              </div>
            </motion.article>
          );
        })}
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} label="Join group">
        {open && (<>
          <h2 className="display h2">{open.title}</h2>
          <p className="muted" style={{ margin: '4px 0 12px' }}>{coach(open.coachId)?.name} · {open.when} · {court(open.courtId)?.name}</p>
          <div className="card row between"><span>Session fee</span><strong>AED {open.price}</strong></div>
          <p className="muted" style={{ fontSize: '.78rem', margin: '10px 0' }}>Payment is held until the session is done, then paid to the coach. Demo: no money moves.</p>
          <button className="btn btn-blade" style={{ width: '100%' }} disabled={busy} onClick={() => join(open)}><span className="shine" />{busy ? 'Processing…' : `Pay AED ${open.price} & join`}</button>
        </>)}
      </Sheet>

      <HostSheet open={host} onClose={() => setHost(false)} onCreate={(g) => { createGroup(g); setHost(false); toast('Group live. Players near the court can see it.'); }} />
    </div>
  );
}

function HostSheet({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (g: Omit<Group, 'id' | 'attendees' | 'sample' | 'mine'>) => void }) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<Group['kind']>('Small group');
  const [courtId, setCourtId] = useState(COURTS[0].id);
  const [when, setWhen] = useState('Sat 10:00');
  const [price, setPrice] = useState(60);
  const [spots, setSpots] = useState(8);
  return (
    <Sheet open={open} onClose={onClose} label="Host a group">
      <h2 className="display h2">Host a group</h2>
      <p className="muted" style={{ margin: '4px 0 12px' }}>Side-hustle friendly: pick a court, a time and a price. Players find you in the Scene and on the court map.</p>
      <div className="field"><label htmlFor="gt">Title</label><input id="gt" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Saturday finishing lab" /></div>
      <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Type</span><div className="chips">{KINDS.map((k) => <button key={k} className={`chip${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div></div>
      <div className="field"><label htmlFor="gc">Court</label><select id="gc" className="input" value={courtId} onChange={(e) => setCourtId(e.target.value)}>{COURTS.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.area}</option>)}</select></div>
      <div className="field"><label htmlFor="gw">When</label><input id="gw" className="input" value={when} onChange={(e) => setWhen(e.target.value)} /></div>
      <div className="grid g2" style={{ gap: 10 }}>
        <div className="field"><label htmlFor="gp">Price (AED)</label><input id="gp" className="input" type="number" min={0} value={price} onChange={(e) => setPrice(+e.target.value)} /></div>
        <div className="field"><label htmlFor="gs">Spots</label><input id="gs" className="input" type="number" min={2} max={30} value={spots} onChange={(e) => setSpots(+e.target.value)} /></div>
      </div>
      <button className="btn btn-blade" style={{ width: '100%', marginTop: 8 }} disabled={!title.trim()} onClick={() => onCreate({ coachId: coachIdentity, title: title.trim(), kind, courtId, when, price, spots, level: 'All levels', blurb: `Hosted by ${coach(coachIdentity)?.name}. ${kind} at ${court(courtId)?.name}.` })}><span className="shine" />Publish group</button>
    </Sheet>
  );
}
