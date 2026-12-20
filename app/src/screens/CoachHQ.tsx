import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CoachForm } from '../components/forms';
import { Avatar, Empty, Loading, PageHead, Seg } from '../components/ui';
import { listBookings, listGroups, listPlayers, setBookingStatus, whenLabel } from '../lib/api';
import { useMe } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

export default function CoachHQ({ evaluate = false }: { evaluate?: boolean }) {
  const { coach } = useMe();
  const toast = useApp((s) => s.toast);
  const [tab, setTab] = useState<'schedule' | 'clients' | 'profile'>(evaluate ? 'clients' : 'schedule');
  const bq = useQuery(coach ? `bookings:coach:${coach.id}` : null, listBookings);
  const gq = useQuery(coach ? 'groups' : null, listGroups);
  const mine = (bq.data ?? []).filter((b) => b.coachId === coach?.id);
  const clientIds = [...new Set(mine.filter((b) => b.playerId && (b.status === 'confirmed' || b.status === 'completed')).map((b) => b.playerId!))];
  const clients = useQuery(coach && tab === 'clients' ? `clients:${clientIds.join()}` : null, () => listPlayers({ ids: clientIds }));
  if (!coach) return <div className="page"><PageHead kicker="Coach HQ" title="Set up" accent="your profile." /><div className="card" style={{ maxWidth: 560 }}><CoachForm onDone={() => toast('Coach profile created')} /></div></div>;
  const act = async (id: string, s: 'confirmed' | 'declined' | 'completed') => { try { await setBookingStatus(id, s); toast(s === 'confirmed' ? 'Session confirmed' : s === 'declined' ? 'Declined' : 'Marked complete'); } catch (e) { toast((e as Error).message); } };
  const reqs = mine.filter((b) => b.status === 'requested');
  const upcoming = mine.filter((b) => b.status === 'confirmed');
  const myGroups = (gq.data ?? []).filter((g) => g.coachId === coach.id);
  return (
    <div className="page">
      <PageHead kicker="Coach HQ" title={coach.name.split(' ')[0]} accent="HQ." sub={coach.verified ? 'Verified coach.' : 'Your profile shows as “claimed” until TBR verifies your credentials.'} />
      <div className="grid g2" style={{ gap: 12, marginTop: 16 }}>
        <div className="card stat"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{reqs.length}</div><div className="muted">Requests waiting</div></div>
        <div className="card stat"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{myGroups.reduce((a, g) => a + g.members.length, 0)}</div><div className="muted">People in your groups</div></div>
      </div>
      <div className="section" style={{ overflowX: 'auto' }}><Seg value={tab} onChange={setTab} label="Coach sections" options={[{ v: 'schedule', l: 'Schedule' }, { v: 'clients', l: 'Clients' }, { v: 'profile', l: 'Profile' }]} /></div>
      {tab === 'schedule' && (bq.loading ? <Loading /> : (
        <div className="col" style={{ gap: 20 }}>
          <div><div className="mono kicker" style={{ marginBottom: 8 }}>Requests</div>{reqs.length ? <div className="col" style={{ gap: 8 }}>{reqs.map((b) => <div key={b.id} className="card"><div className="row between"><div><strong>{b.playerName ?? 'Player'}</strong><div className="muted" style={{ fontSize: '.82rem' }}>{b.startsAt ? whenLabel(b.startsAt) : ''}{b.note ? ` · “${b.note}”` : ''}</div></div><span className="row" style={{ gap: 6 }}><button className="btn btn-blade btn-sm" onClick={() => act(b.id, 'confirmed')}><Check size={15} aria-hidden="true" />Confirm</button><button className="icon-btn" aria-label="Decline" onClick={() => act(b.id, 'declined')}><X size={18} aria-hidden="true" /></button></span></div></div>)}</div> : <Empty title="No requests" text="When a player requests a session it lands here. Share your profile to get your first." action={<Link className="btn btn-ghost" to={`/coaches/${coach.id}`}>View my public profile</Link>} />}</div>
          {upcoming.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Confirmed</div><div className="card">{upcoming.map((b) => <div key={b.id} className="list-row"><div className="grow"><strong>{b.playerName}</strong><div className="muted" style={{ fontSize: '.8rem' }}>{b.startsAt ? whenLabel(b.startsAt) : ''}</div></div><button className="btn btn-ghost btn-sm" onClick={() => act(b.id, 'completed')}>Mark done</button></div>)}</div></div>}
        </div>
      ))}
      {tab === 'clients' && (clients.loading ? <Loading /> : (clients.data ?? []).length ? <div className="col" style={{ gap: 8 }}>{(clients.data ?? []).map((p) => <Link key={p.id} to={`/passport/${p.id}`} className="card hover row between"><span className="row" style={{ gap: 12 }}><Avatar src={p.photo} name={p.name} size={42} /><span><strong>{p.name}</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>{p.rating1v1} · {p.age}y</span></span></span><span className="btn btn-ghost btn-sm">Open · evaluate</span></Link>)}</div> : <Empty title="No clients yet" text="Players you've confirmed sessions with appear here. Open their Passport to write an evaluation." />)}
      {tab === 'profile' && <div className="card" style={{ maxWidth: 560 }}><CoachForm existing={coach} onDone={() => toast('Profile saved')} /></div>}
    </div>
  );
}
