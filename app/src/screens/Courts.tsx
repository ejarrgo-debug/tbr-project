import { motion } from 'motion/react';
import { Plus, Snowflake, Warehouse } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ACADEMIES, SLOTS, emirates } from '../data/mock';
import type { CourtSlot, Emirate } from '../data/types';
import { checkout, isLive } from '../lib/integrations';
import { useApp } from '../lib/store';
import { CountUp, DemoFlag, Integration, PageHead, Seg, Sheet } from '../components/ui';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIMES = ['06:00', '09:00', '13:00', '15:00', '22:00'];

export default function Courts() {
  const { bookedSlots, book, toast, role } = useApp();
  const [view, setView] = useState<'book' | 'list'>(role === 'academy' ? 'list' : 'book');
  const [em, setEm] = useState<Emirate | 'All'>('Dubai');
  const [sel, setSel] = useState<CourtSlot | null>(null);
  const [busy, setBusy] = useState(false);
  const slots = useMemo(() => SLOTS.filter((s) => em === 'All' || s.emirate === em), [em]);
  const mine = SLOTS.filter((s) => s.academyId === 'a1');
  const util = Math.round((mine.filter((s) => bookedSlots.includes(s.id)).length / Math.max(1, mine.length)) * 100);

  return (
    <div className="page">
      <PageHead kicker="Court exchange" title="Indoor hours," accent="unlocked." sub="Academies rent out the hours their halls sit empty. Players, coaches and teams book them by the hour, with AC, without phone calls." right={<DemoFlag />} />
      <div style={{ marginTop: 14 }}><Seg value={view} onChange={setView} label="Court exchange" options={[{ v: 'book', l: 'Book a court' }, { v: 'list', l: 'My hall (academy)' }]} /></div>

      {view === 'book' ? (<>
        <div className="chips" style={{ marginTop: 12 }}>{(['All', ...emirates] as const).map((e) => <button key={e} className={`chip${em === e ? ' on' : ''}`} aria-pressed={em === e} onClick={() => setEm(e)}>{e}</button>)}</div>
        <div className="card section" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 640, borderCollapse: 'separate', borderSpacing: 6 }}>
            <thead><tr><th />{DAYS.map((d) => <th key={d} className="mono muted" style={{ fontWeight: 500 }}>{d}</th>)}</tr></thead>
            <tbody>
              {TIMES.map((t) => (
                <tr key={t}>
                  <td className="mono muted" style={{ whiteSpace: 'nowrap', paddingRight: 6 }}>{t}</td>
                  {DAYS.map((d) => {
                    const here = slots.filter((s) => s.day === d && s.time === t);
                    const open = here.filter((s) => !bookedSlots.includes(s.id));
                    const cheapest = open.sort((a, b) => a.price - b.price)[0];
                    return (
                      <td key={d}>
                        {cheapest ? (
                          <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }} onClick={() => setSel(cheapest)} aria-label={`${d} ${t}, ${open.length} halls open from AED ${cheapest.price}`}
                            style={{ width: '100%', minHeight: 52, borderRadius: 4, background: 'linear-gradient(160deg, rgba(227,24,44,.22), var(--pitch-2))', border: '1px solid rgba(227,24,44,.35)', fontSize: '.75rem', lineHeight: 1.25 }}>
                            <strong className="tnum">AED {cheapest.price}</strong><br /><span className="muted">{open.length} open</span>
                          </motion.button>
                        ) : <div style={{ minHeight: 52, borderRadius: 4, background: 'var(--pitch-2)', opacity: 0.4 }} aria-label={`${d} ${t}, none open`} />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>) : (
        <div className="grid lg-split section" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-title"><strong className="row" style={{ gap: 8 }}><Warehouse size={18} aria-hidden="true" />{ACADEMIES[0].name} Hall</strong><button className="btn btn-blade btn-sm" onClick={() => toast('New hours published to the exchange')}><Plus size={15} aria-hidden="true" />Add hours</button></div>
            {mine.slice(0, 10).map((s) => {
              const b = bookedSlots.includes(s.id);
              return (
                <div key={s.id} className="list-row">
                  <div style={{ width: 70 }}><div style={{ fontWeight: 700 }}>{s.day}</div><div className="mono muted">{s.time}</div></div>
                  <div className="grow muted" style={{ fontSize: '.85rem' }}>{s.durationH}h · <Snowflake size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> AC</div>
                  <span className="tnum">AED {s.price}</span>
                  <span className={`tag ${b ? 'win' : ''}`}>{b ? 'Booked' : 'Listed'}</span>
                </div>
              );
            })}
          </div>
          <div className="card">
            <strong>Dead hours, now revenue</strong>
            <div className="display chrome-text" style={{ fontSize: '3rem', marginTop: 10 }}><CountUp to={6240} prefix="AED " /></div>
            <div className="mono muted">Earned from the exchange this month</div>
            <div className="hr" />
            <div className="row between"><span className="muted">Listed hours booked</span><strong>{util}%</strong></div>
            <div className="bar-track" style={{ marginTop: 8 }}><motion.div className="bar-fill blade" initial={{ scaleX: 0 }} animate={{ scaleX: util / 100 }} transition={{ duration: 1 }} /></div>
            <p className="muted" style={{ fontSize: '.8rem', marginTop: 12 }}>You set the price and the rules (members first, age limits, coach-only). Payment lands before the booking starts.</p>
          </div>
        </div>
      )}

      <Sheet open={!!sel} onClose={() => setSel(null)} label="Book court">
        {sel && (
          <div>
            <div className="mono kicker">Court booking</div>
            <h2 className="display h2" style={{ margin: '10px 0 4px' }}>{sel.venue}</h2>
            <div className="muted">{sel.emirate} · {sel.day} {sel.time} · {sel.durationH}h · Indoor, AC</div>
            <div className="card" style={{ marginTop: 16 }}>
              <div className="list-row"><span className="grow">Court hire, {sel.durationH}h</span><span className="tnum">AED {sel.price}</span></div>
              <div className="list-row"><strong className="grow">Total</strong><strong className="tnum">AED {sel.price}</strong></div>
            </div>
            {!isLive.payments && <div style={{ marginTop: 12 }}><Integration>Demo checkout, nothing is charged.</Integration></div>}
            <button className="btn btn-blade btn-block" style={{ marginTop: 16 }} disabled={busy} onClick={async () => {
              setBusy(true); await checkout({ amountAed: sel.price, description: sel.venue, payee: sel.academyId, kind: 'court' }); setBusy(false);
              book({ kind: 'court', title: sel.id, when: `${sel.day} ${sel.time}`, amount: sel.price }); toast(`Court booked: ${sel.day} ${sel.time}`); setSel(null);
            }}><span className="shine" />{busy ? 'Processing…' : `Book for AED ${sel.price}`}</button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
