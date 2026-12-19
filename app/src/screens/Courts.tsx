import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Text } from '../components/forms';
import { Empty, ErrorNote, Loading, PageHead, Sheet } from '../components/ui';
import { addSlot, deleteSlot, friendly, listAcademies, listBookings, listSlots, requestCourtSlot, whenLabel } from '../lib/api';
import { useMe, useMyPlayer, myActiveAcademy } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import type { CourtSlot } from '../data/types';

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

/** Court exchange: academies list empty hours, others request them. The academy confirms; payment happens on site. */
export default function Courts() {
  const { role, userId } = useMe();
  const academy = useMe(myActiveAcademy);
  const me = useMyPlayer();
  const toast = useApp((s) => s.toast);
  const sq = useQuery('slots', listSlots), aq = useQuery('academies', listAcademies), bq = useQuery(`bookings:${userId}`, listBookings);
  const [open, setOpen] = useState(false);
  const academies = aq.data ?? [];
  const mineBookings = (bq.data ?? []).filter((b) => b.kind === 'court' && b.buyerId === userId);
  const requested = new Set(mineBookings.filter((b) => b.status === 'requested' || b.status === 'confirmed').map((b) => b.slotId));
  const isOwner = role === 'academy' && !!academy;

  return (
    <div className="page">
      <PageHead kicker="Court exchange" title="Empty hours." accent="Full courts." sub="Academies list hours they aren't using. Players and coaches request them. The academy confirms, and you pay on site." right={isOwner ? <button className="btn btn-blade btn-sm" onClick={() => setOpen(true)}><Plus size={15} aria-hidden="true" />List hours</button> : undefined} />
      <div style={{ marginTop: 16 }}>
        {sq.loading ? <Loading /> : sq.error && !sq.data ? <ErrorNote msg={sq.error} retry={sq.reload} /> : (sq.data ?? []).length === 0 ? (
          <Empty Icon={CalendarClock} title="No hours listed yet" text={isOwner ? 'List the first open court slot. Coaches and players nearby will see it.' : 'When an academy lists open court hours, they show up here for you to request.'} action={isOwner ? <button className="btn btn-blade" onClick={() => setOpen(true)}>List hours</button> : role === 'academy' ? <Link className="btn btn-ghost" to="/">Set up your academy first</Link> : undefined} />
        ) : (
          <div className="card">
            {(sq.data ?? []).map((s) => {
              const ac = academies.find((a) => a.id === s.academyId);
              const mine = academy?.id === s.academyId;
              return (
                <div key={s.id} className="list-row">
                  <div className="grow"><div style={{ fontWeight: 600 }}>{s.venue || ac?.name}</div><div className="muted" style={{ fontSize: '.8rem' }}>{ac?.name} · {whenLabel(s.startsAt)} · {s.durationH}h</div></div>
                  <div className="display tnum" style={{ fontSize: '1.1rem' }}>{s.price ? `AED ${s.price}` : 'Free'}</div>
                  {mine ? <button className="icon-btn" aria-label="Remove slot" onClick={async () => { await deleteSlot(s.id); toast('Slot removed'); }}><Trash2 size={17} aria-hidden="true" /></button>
                    : <button className="btn btn-blade btn-sm" disabled={s.booked || requested.has(s.id) || !userId} onClick={async () => { try { await requestCourtSlot({ uid: userId!, slotId: s.id, playerId: me?.id, label: `${s.venue || ac?.name} · ${whenLabel(s.startsAt)}`, amount: s.price, startsAt: s.startsAt, note: '' }); toast('Request sent. The academy will confirm.'); } catch (e) { toast((e as Error).message); } }}>{s.booked ? 'Booked' : requested.has(s.id) ? 'Requested' : 'Request'}</button>}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {isOwner && <SlotSheet open={open} onClose={() => setOpen(false)} academyId={academy!.id} venue={academy!.name} />}
    </div>
  );
}

function SlotSheet({ open, onClose, academyId, venue }: { open: boolean; onClose: () => void; academyId: string; venue: string }) {
  const toast = useApp((s) => s.toast);
  const [f, setF] = useState({ venue, at: localInput(new Date(Date.now() + 24 * 3600e3)), hours: '1', price: '' }); const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label="List court hours">
      <h2 className="display h2" style={{ marginBottom: 14 }}>List court hours</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); const w = new Date(f.at); if (isNaN(+w) || +w < Date.now()) return setErr('Pick a time in the future.'); const h = Number(f.hours); if (!h || h < 0.5 || h > 8) return setErr('Duration must be 0.5–8 hours.'); try { await addSlot({ academyId, venue: f.venue, startsAt: w.toISOString(), durationH: h, price: Number(f.price) || 0 }); toast('Hours listed'); onClose(); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Text id="sl-v" label="Venue / court" value={f.venue} set={(v) => setF({ ...f, venue: v })} required />
        <Text id="sl-t" label="Starts" type="datetime-local" value={f.at} set={(v) => setF({ ...f, at: v })} />
        <div className="grid g2" style={{ gap: 12 }}><Text id="sl-h" label="Hours" value={f.hours} set={(v) => setF({ ...f, hours: v })} inputMode="decimal" /><Text id="sl-p" label="Price (AED)" value={f.price} set={(v) => setF({ ...f, price: v })} inputMode="numeric" placeholder="Free" /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">List it</button>
      </form>
    </Sheet>
  );
}
export type { CourtSlot };
