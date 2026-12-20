import { LOCALE } from '../i18n';
import { Plus, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Area, Pick, Text } from '../components/forms';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Sheet } from '../components/ui';
import { emirates } from '../data/content';
import { createEvent, deleteEvent, enterEvent, friendly, getEvent, leaveEvent, listEvents, listPlayers } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

const fmt = (d: string) => new Date(d).toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export default function Events() {
  const { role, academies, coach, profile } = useMe();
  const q = useQuery('events', listEvents);
  const [open, setOpen] = useState(false);
  const canHost = (role === 'academy' && academies.length > 0) || (role === 'coach' && !!coach);
  const upcoming = (q.data ?? []).filter((e) => e.startsOn >= new Date().toISOString().slice(0, 10));
  return (
    <div className="page">
      <PageHead kicker="Events" title="Compete." accent="Get seen." sub="Tournaments, qualifiers and leagues run by academies and coaches. Results count toward your Passport once the organizer confirms them." right={canHost ? <button className="btn btn-blade btn-sm" onClick={() => setOpen(true)}><Plus size={15} aria-hidden="true" />Create event</button> : undefined} />
      <div style={{ marginTop: 16 }}>
        {q.loading ? <Loading /> : q.error && !q.data ? <ErrorNote msg={q.error} retry={q.reload} /> : upcoming.length === 0 ? <Empty Icon={Trophy} title="No upcoming events" text={canHost ? 'Create the first event and players can enter right away.' : 'Organizers post events here. Check back soon.'} action={canHost ? <button className="btn btn-blade" onClick={() => setOpen(true)}>Create event</button> : undefined} /> : (
          <div className="grid md-g2" style={{ gap: 14 }}>
            {upcoming.map((e) => (
              <Link key={e.id} to={`/events/${e.id}`} className="card hover">
                <div className="row between"><span className="tag blade">{e.kind}</span>{e.sanctioned && <span className="tag win">Sanctioned</span>}</div>
                <h2 className="display h3" style={{ margin: '10px 0 4px' }}>{e.name}</h2>
                <div className="muted" style={{ fontSize: '.84rem' }}>{fmt(e.startsOn)} · {e.emirate ?? 'UAE'} · {e.ageGroup}</div>
                <div className="row between" style={{ marginTop: 12 }}><span className="muted" style={{ fontSize: '.84rem' }}>{e.entrants}/{e.spots} entered{e.minRating ? ` · ${e.minRating}+` : ''}</span><span className="muted" style={{ fontSize: '.82rem' }}>by {e.organizerName}</span></div>
              </Link>
            ))}
          </div>
        )}
      </div>
      {canHost && <NewEvent open={open} onClose={() => setOpen(false)} organizer={role === 'academy' ? academies[0].name : coach?.name ?? profile?.displayName ?? ''} />}
    </div>
  );
}

export function EventDetail() {
  const { id } = useParams();
  const q = useQuery(`event:${id}`, () => getEvent(id!));
  const me = useMyPlayer();
  const { userId } = useMe();
  const toast = useApp((s) => s.toast);
  const e = q.data;
  const entrants = useQuery(e ? `entrants:${e.players.join()}` : null, () => listPlayers({ ids: e!.players }));
  if (q.loading) return <div className="page"><Loading rows={2} /></div>;
  if (!e) return <div className="page"><Empty title="Event not found" action={<Link className="btn btn-ghost" to="/events">All events</Link>} /></div>;
  const entered = !!me && e.players.includes(me.id);
  const eligible = !me || me.rating1v1 >= e.minRating;
  const full = e.entrants >= e.spots;
  const guard = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); } catch (x) { toast(friendly((x as Error).message)); } };
  return (
    <div className="page">
      <div className="card notch" style={{ marginTop: 20 }}>
        <div className="row between"><span className="tag blade">{e.kind}</span>{e.sanctioned ? <span className="tag win">Sanctioned</span> : <span className="tag">Community event</span>}</div>
        <h1 className="display h2" style={{ margin: '10px 0 4px' }}>{e.name}</h1>
        <div className="muted">{fmt(e.startsOn)} · {e.emirate ?? 'UAE'} · {e.ageGroup} · by {e.organizerName}</div>
        {e.description && <p style={{ marginTop: 14 }}>{e.description}</p>}
        {e.prize && <p style={{ marginTop: 8 }}><strong>Prize:</strong> {e.prize}</p>}
        <div className="row between wrap-row" style={{ marginTop: 16, gap: 10 }}>
          <span className="muted">{e.entrants}/{e.spots} entered{e.minRating ? ` · ${e.minRating}+ rating` : ''}</span>
          {e.organizerId === userId ? <button className="btn btn-ghost btn-sm" onClick={() => guard(async () => { await deleteEvent(e.id); history.back(); }, 'Event removed')}>Remove event</button>
            : me ? <button className={`btn ${entered ? 'btn-chrome' : 'btn-blade'}`} disabled={(!entered && (full || !eligible))} onClick={() => guard(() => (entered ? leaveEvent(e.id, me.id) : enterEvent(e.id, me.id)), entered ? 'You withdrew' : 'You’re entered')}>{entered ? 'Entered ✓ · tap to withdraw' : full ? 'Full' : !eligible ? `Needs ${e.minRating}+ rating` : 'Enter'}</button> : null}
        </div>
      </div>
      <section className="section"><h2 className="display h3" style={{ marginBottom: 10 }}>Entrants</h2>
        {entrants.loading ? <Loading rows={1} /> : (entrants.data ?? []).length ? <div className="card">{(entrants.data ?? []).map((p) => <Link key={p.id} to={`/passport/${p.id}`} className="list-row"><Avatar src={p.photo} name={p.name} size={36} /><div className="grow">{p.name}</div><span className="tnum">{p.rating1v1}</span></Link>)}</div> : <p className="muted">Nobody has entered yet.</p>}
      </section>
    </div>
  );
}

function NewEvent({ open, onClose, organizer }: { open: boolean; onClose: () => void; organizer: string }) {
  const toast = useApp((s) => s.toast);
  const [f, setF] = useState({ name: '', date: '', emirate: '', min: '0', spots: '16', age: 'Open', kind: 'Open', prize: '', desc: '' }); const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label="Create event">
      <h2 className="display h2" style={{ marginBottom: 14 }}>Create an event</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!f.name.trim()) return setErr('Name the event.'); if (!f.date || f.date < new Date().toISOString().slice(0, 10)) return setErr('Pick a date in the future.'); if (!f.emirate) return setErr('Pick the emirate.'); const spots = Number(f.spots); if (!spots || spots < 2 || spots > 256) return setErr('Spots must be 2–256.'); try { await createEvent({ name: f.name, kind: f.kind, startsOn: f.date, emirate: f.emirate, minRating: Number(f.min) || 0, spots, ageGroup: f.age, organizerName: organizer, description: f.desc, prize: f.prize }); toast('Event created'); onClose(); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Text id="ev-n" label="Event name" value={f.name} set={(v) => setF({ ...f, name: v })} maxLength={70} required />
        <div className="grid g2" style={{ gap: 12 }}><Text id="ev-d" label="Date" type="date" value={f.date} set={(v) => setF({ ...f, date: v })} required /><Pick id="ev-e" label="Emirate" value={f.emirate} set={(v) => setF({ ...f, emirate: v })} options={emirates} placeholder="Choose" required /></div>
        <div className="grid g2" style={{ gap: 12 }}><Pick id="ev-k" label="Type" value={f.kind} set={(v) => setF({ ...f, kind: v })} options={['Open', 'Qualifier', 'League', 'Championship']} /><Pick id="ev-a" label="Age group" value={f.age} set={(v) => setF({ ...f, age: v })} options={['Open', 'U12', 'U14', 'U16', 'U18', 'Adults', 'Women']} /></div>
        <div className="grid g2" style={{ gap: 12 }}><Text id="ev-m" label="Minimum rating" value={f.min} set={(v) => setF({ ...f, min: v })} inputMode="numeric" /><Text id="ev-s" label="Spots" value={f.spots} set={(v) => setF({ ...f, spots: v })} inputMode="numeric" /></div>
        <Text id="ev-p" label="Prize (optional)" value={f.prize} set={(v) => setF({ ...f, prize: v })} />
        <Area id="ev-x" label="Details" value={f.desc} set={(v) => setF({ ...f, desc: v })} maxLength={400} />
        <p className="muted" style={{ fontSize: '.8rem' }}>Shown as a community event. “Sanctioned” is only added by TBR.</p>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Create event</button>
      </form>
    </Sheet>
  );
}
