import { Check, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AcademyForm, Text } from '../components/forms';
import { Avatar, Empty, Loading, PageHead, Seg } from '../components/ui';
import { WEEKDAYS } from '../data/content';
import type { ScheduleRow } from '../data/types';
import { academyMembers, answerTrial, decideMember, friendly, listAttendance, listBookings, listSlots, listTrials, markAttendance, saveAcademy, setBookingStatus, whenLabel } from '../lib/api';
import { myActiveAcademy, useMe } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

type Tab = 'roster' | 'trials' | 'courts' | 'page';
const today = () => new Date().toISOString().slice(0, 10);

export default function AcademyDash() {
  const a = useMe(myActiveAcademy);
  const { academies, setActiveAcademy, userId } = useMe();
  const toast = useApp((s) => s.toast);
  const [tab, setTab] = useState<Tab>('roster'); const [adding, setAdding] = useState(false);
  const rq = useQuery(a ? `roster:${a.id}` : null, () => academyMembers(a!.id));
  const tq = useQuery(a ? `trials:${a.id}` : null, listTrials);
  const bq = useQuery(a ? `bookings:${userId}` : null, listBookings);
  const sq = useQuery(a ? 'slots' : null, listSlots);
  const aq = useQuery(a ? `att:${a.id}:${today()}` : null, () => listAttendance(a!.id, today()));
  const guard = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); } catch (e) { toast(friendly((e as Error).message)); } };

  if (!a || adding) return <div className="page"><PageHead kicker="Academy dashboard" title="Create your" accent="academy page." sub="Your public page: trials, schedule, videos and the friends who train with you." /><div className="card" style={{ maxWidth: 560 }}><AcademyForm onDone={(id) => { setActiveAcademy(id); setAdding(false); toast('Academy page created'); }} /></div></div>;

  const roster = rq.data ?? [];
  const pendingMembers = roster.filter((p) => !p.academyConfirmed);
  const members = roster.filter((p) => p.academyConfirmed);
  const trials = (tq.data ?? []).filter((t) => t.academyId === a.id);
  const slotIds = new Set((sq.data ?? []).filter((s) => s.academyId === a.id).map((s) => s.id));
  const courtReqs = (bq.data ?? []).filter((b) => b.kind === 'court' && b.slotId && slotIds.has(b.slotId));
  const att = aq.data ?? {};
  return (
    <div className="page">
      <PageHead kicker="Academy dashboard" title={a.name} accent="HQ." right={<div className="row" style={{ gap: 8 }}>{academies.length > 1 && <select className="input" style={{ width: 170 }} aria-label="Academy" value={a.id} onChange={(e) => setActiveAcademy(e.target.value)}>{academies.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}<button className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}><Plus size={15} aria-hidden="true" />Another</button><Link to={`/academies/${a.id}`} className="btn btn-ghost btn-sm">Public page</Link></div>} />
      <div className="grid g2" style={{ gap: 12, marginTop: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
        <div className="card stat"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{members.length}</div><div className="muted">Players</div></div>
        <div className="card stat"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{pendingMembers.length + trials.filter((t) => t.status === 'pending').length}</div><div className="muted">Waiting on you</div></div>
        <div className="card stat"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{courtReqs.filter((b) => b.status === 'requested').length}</div><div className="muted">Court requests</div></div>
      </div>
      <div className="section" style={{ overflowX: 'auto' }}><Seg value={tab} onChange={setTab} label="Dashboard sections" options={[{ v: 'roster', l: 'Roster' }, { v: 'trials', l: 'Trials' }, { v: 'courts', l: 'Court requests' }, { v: 'page', l: 'Page' }]} /></div>

      {tab === 'roster' && (rq.loading ? <Loading /> : (
        <div className="col" style={{ gap: 18 }}>
          {pendingMembers.length > 0 && <div><div className="mono kicker" style={{ marginBottom: 8 }}>Say they train here</div><div className="card">{pendingMembers.map((p) => <div key={p.id} className="list-row"><Avatar src={p.photo} name={p.name} size={40} /><div className="grow"><Link to={`/passport/${p.id}`} style={{ fontWeight: 600 }}>{p.name}</Link><div className="muted" style={{ fontSize: '.78rem' }}>{p.age}y · {p.rating1v1}</div></div><button className="btn btn-blade btn-sm" onClick={() => guard(() => decideMember(p.id, true), 'Confirmed')}><Check size={15} aria-hidden="true" />Confirm</button><button className="icon-btn" aria-label={`Reject ${p.name}`} onClick={() => guard(() => decideMember(p.id, false), 'Removed')}><X size={18} aria-hidden="true" /></button></div>)}</div></div>}
          {members.length ? <div><div className="row between" style={{ marginBottom: 8 }}><span className="mono kicker">Today's attendance</span><span className="muted tnum">{Object.values(att).filter(Boolean).length}/{members.length}</span></div><div className="card">{members.map((p) => <div key={p.id} className="list-row"><Avatar src={p.photo} name={p.name} size={40} /><div className="grow"><Link to={`/passport/${p.id}`} style={{ fontWeight: 600 }}>{p.name}</Link><div className="muted" style={{ fontSize: '.78rem' }}>{p.age}y · {p.rating1v1} · {p.games} games</div></div><button className={`btn btn-sm ${att[p.id] ? 'btn-chrome' : 'btn-ghost'}`} aria-pressed={!!att[p.id]} onClick={() => guard(() => markAttendance(a.id, p.id, today(), !att[p.id]), att[p.id] ? 'Unmarked' : 'Marked present')}>{att[p.id] ? 'Present ✓' : 'Mark present'}</button></div>)}</div></div>
            : !pendingMembers.length && <Empty title="No players yet" text="Players pick your academy on their Passport (Journey tab), then you confirm them here. Share your public page to get the first ones." action={<Link className="btn btn-ghost" to={`/academies/${a.id}`}>View public page</Link>} />}
        </div>
      ))}

      {tab === 'trials' && (tq.loading ? <Loading /> : trials.length ? <div className="card">{trials.map((t) => <div key={t.id} className="list-row"><Avatar src={t.player.photo} name={t.player.name} size={40} /><div className="grow"><Link to={`/passport/${t.player.id}`} style={{ fontWeight: 600 }}>{t.player.name}</Link><div className="muted" style={{ fontSize: '.78rem' }}>{t.session} · {t.player.rating1v1} · {t.player.age}y</div></div>{t.status === 'pending' ? <><button className="btn btn-blade btn-sm" onClick={() => guard(() => answerTrial(t.id, 'confirmed'), 'Trial confirmed')}>Confirm</button><button className="icon-btn" aria-label="Decline" onClick={() => guard(() => answerTrial(t.id, 'declined'), 'Declined')}><X size={18} aria-hidden="true" /></button></> : <span className={`tag ${t.status === 'confirmed' ? 'win' : ''}`}>{t.status}</span>}</div>)}</div> : <Empty title="No trial requests" text="Players request a trial from your public page. They land here." />)}

      {tab === 'courts' && (courtReqs.length ? <div className="card">{courtReqs.map((b) => <div key={b.id} className="list-row"><div className="grow"><strong>{b.label}</strong><div className="muted" style={{ fontSize: '.78rem' }}>{b.playerName ?? 'Requested'}{b.startsAt ? ` · ${whenLabel(b.startsAt)}` : ''}</div></div>{b.status === 'requested' ? <><button className="btn btn-blade btn-sm" onClick={() => guard(() => setBookingStatus(b.id, 'confirmed'), 'Confirmed')}>Confirm</button><button className="icon-btn" aria-label="Decline" onClick={() => guard(() => setBookingStatus(b.id, 'declined'), 'Declined')}><X size={18} aria-hidden="true" /></button></> : <span className="tag">{b.status}</span>}</div>)}</div> : <Empty title="No court requests" text="List open hours in the Court exchange and requests appear here." action={<Link className="btn btn-blade" to="/courts">Open Court exchange</Link>} />)}

      {tab === 'page' && (
        <div className="grid md-g2" style={{ gap: 16, alignItems: 'start' }}>
          <div className="card"><h2 className="display h3" style={{ marginBottom: 12 }}>Academy details</h2><AcademyForm existing={a} onDone={() => toast('Saved')} /></div>
          <ScheduleEditor key={a.id} academyId={a.id} initial={a.schedule} onSave={async (rows) => { await guard(async () => { await saveAcademy(userId!, a.id, { name: a.name, emirate: a.emirate, area: a.area, tagline: a.tagline, vibes: a.vibes, schedule: rows, trialPrice: a.trialPrice, trialNote: a.trialNote, facilities: a.facilities, ageGroups: a.ageGroups, founded: a.founded, monthlyFee: a.monthlyFee, hue: a.hue }); await useMe.getState().reload(); }, 'Schedule saved'); }} />
        </div>
      )}
    </div>
  );
}

function ScheduleEditor({ initial, onSave }: { academyId: string; initial: ScheduleRow[]; onSave: (r: ScheduleRow[]) => Promise<void> }) {
  const [rows, setRows] = useState<ScheduleRow[]>(initial);
  const [r, setR] = useState<ScheduleRow>({ day: 'Mon', time: '', group: '' });
  return (
    <div className="card">
      <h2 className="display h3" style={{ marginBottom: 6 }}>Weekly schedule</h2>
      <p className="muted" style={{ fontSize: '.84rem', marginBottom: 12 }}>This is what players pick from when they request a trial.</p>
      {rows.map((x, i) => <div key={i} className="list-row"><span className="display" style={{ width: 52 }}>{x.day}</span><div className="grow">{x.time} · {x.group}</div><button className="icon-btn" aria-label="Remove" onClick={() => setRows(rows.filter((_, k) => k !== i))}><Trash2 size={16} aria-hidden="true" /></button></div>)}
      <div className="col" style={{ gap: 10, marginTop: 12 }}>
        <div className="grid g2" style={{ gap: 10 }}>
          <div className="field"><label htmlFor="sc-d">Day</label><select id="sc-d" className="input" value={r.day} onChange={(e) => setR({ ...r, day: e.target.value })}>{WEEKDAYS.map((d) => <option key={d}>{d}</option>)}</select></div>
          <Text id="sc-t" label="Time" value={r.time} set={(v) => setR({ ...r, time: v })} placeholder="17:00–18:30" />
        </div>
        <Text id="sc-g" label="Group" value={r.group} set={(v) => setR({ ...r, group: v })} placeholder="U14 skills" />
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-ghost" disabled={!r.time.trim() || !r.group.trim()} onClick={() => { setRows([...rows, { ...r, time: r.time.trim(), group: r.group.trim() }]); setR({ day: r.day, time: '', group: '' }); }}>Add session</button>
          <button className="btn btn-blade" style={{ flex: 1 }} onClick={() => onSave(rows)}>Save schedule</button>
        </div>
      </div>
    </div>
  );
}
