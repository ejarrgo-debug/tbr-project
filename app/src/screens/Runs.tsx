import { AnimatePresence, motion } from 'motion/react';
import { Crown, MapPinPlus, MapPinned, Plus, Snowflake, Sun, Swords, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RealCourtMap } from '../components/CourtMap';
import { PlaceSearch, type PlacePick } from '../components/PlaceSearch';
import type { Place } from '../lib/places';
import { Chips, Field, Pick, Text } from '../components/forms';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Sheet } from '../components/ui';
import { RUN_FORMATS, RUN_LEVELS, emirates } from '../data/content';
import type { Court, Emirate, Run } from '../data/types';
import { addCourt, cancelRun, deleteCourt, friendly, hostRun, joinRun, leaveRun, listCourts, listRuns, sendChallenge } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function Runs() {
  const [emirate, setEmirate] = useState<Emirate | 'All'>('All');
  const [sel, setSel] = useState<string | null>(null);
  const [host, setHost] = useState(false); const [adding, setAdding] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom?: number; k: number } | null>(null);
  const [found, setFound] = useState<Place | null>(null);
  const [prefill, setPrefill] = useState<Place | null>(null);
  const goPlace = (pl: Place, add: boolean) => {
    setFocus({ lat: pl.lat, lng: pl.lng, k: Date.now() });
    if (add) { setPin({ lat: pl.lat, lng: pl.lng }); setPrefill(pl); setFound(null); } else { setFound(pl); setSel(null); }
  };
  const onSearch = (p: PlacePick) => {
    if (p.type === 'court') { setSel(p.court.id); setAdding(false); setFound(null); setPin(null); }
    else goPlace(p.place, adding);
  };
  const toast = useApp((s) => s.toast);
  const me = useMyPlayer();
  const { players, userId } = useMe();
  const myIds = players.map((p) => p.id);
  const cq = useQuery('courts', listCourts), rq = useQuery('runs', listRuns, { every: 60000 });
  const courts = (cq.data ?? []).filter((c) => emirate === 'All' || c.emirate === emirate);
  const runsAll = rq.data ?? [];
  const c = (cq.data ?? []).find((x) => x.id === sel);
  const runs = runsAll.filter((r) => emirate === 'All' || (cq.data ?? []).find((x) => x.id === r.courtId)?.emirate === emirate);
  const live = runsAll.filter((r) => r.startsInMin <= 60 && r.startsInMin > -120).map((r) => r.courtId);
  const guard = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); } catch (e) { toast((e as Error).message); } };

  return (
    <div className="page">
      <PageHead kicker="Live court map" title="Every court." accent="Every crown." sub="Find a run, see who holds each court, and take it from them. Kings are decided by confirmed 1v1s on that court."
        right={<div className="row" style={{ gap: 8 }}><button className="btn btn-ghost btn-sm" onClick={() => { setAdding(true); setPin(null); }}><MapPinPlus size={15} aria-hidden="true" />Add court</button><button className="btn btn-blade btn-sm" onClick={() => setHost(true)} disabled={!me || !(cq.data ?? []).length}><Plus size={15} aria-hidden="true" />Host</button></div>} />

      <div className="chips" style={{ marginTop: 14 }}>
        {(['All', ...emirates] as const).map((e) => <button key={e} className={`chip${emirate === e ? ' on' : ''}`} onClick={() => setEmirate(e)} aria-pressed={emirate === e}>{e}</button>)}
      </div>

      {cq.loading ? <div style={{ marginTop: 14 }}><Loading rows={2} /></div> : cq.error && !cq.data ? <div style={{ marginTop: 14 }}><ErrorNote msg={cq.error} retry={cq.reload} /></div> : (
        <div className="grid lg-split" style={{ gap: 16, marginTop: 14 }}>
          {!mapFailed ? (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <RealCourtMap courts={courts} selected={sel} onSelect={setSel} onFail={() => setMapFailed(true)} myId={myIds} liveCourtIds={live} picking={adding} picked={pin} onPick={setPin} focus={focus} overlay={<PlaceSearch courts={cq.data ?? []} onPick={onSearch} placeholder={adding ? 'Search the place, e.g. Uptown Mirdif' : 'Search a court, area or place'} />} />
              {!courts.length && !adding && <p className="muted" style={{ padding: '10px 14px', fontSize: '.86rem' }}>No courts on the map yet. Add the first one: tap <strong>Add court</strong>, then tap the map where it is.</p>}
            </div>
          ) : <Empty title="The map couldn't load" text="Courts are still listed below. Check your connection and refresh to try the map again." />}

          <AnimatePresence mode="wait">
            {adding ? (
              <AddCourt key="add" prefill={prefill} onClose={() => { setAdding(false); setPin(null); setPrefill(null); }} pin={pin} onDone={(id) => { setAdding(false); setPin(null); setPrefill(null); setSel(id); toast('Court added to the map'); }} />
            ) : found && !c ? (
              <motion.div key={`f${found.id}`} className="card notch" style={{ alignSelf: 'start' }} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <div className="mono kicker">{found.kind}</div>
                <h2 className="display h2" style={{ marginTop: 8 }}>{found.name}</h2>
                <div className="muted">{[found.area, found.emirate].filter(Boolean).join(' · ')}</div>
                {(() => { const near = (cq.data ?? []).filter((x) => Math.abs(x.lat - found.lat) < 0.02 && Math.abs(x.lng - found.lng) < 0.02); return near.length ? (
                  <div style={{ marginTop: 14 }}><div className="mono kicker" style={{ marginBottom: 6 }}>TBR courts nearby</div>
                    {near.slice(0, 4).map((x) => <button key={x.id} className="list-row" style={{ width: '100%', textAlign: 'start' }} onClick={() => { setSel(x.id); setFound(null); }}><MapPinned size={16} className="blade-c" aria-hidden="true" /><span className="grow" style={{ flex: 1 }}>{x.name}</span></button>)}
                  </div>) : <p className="muted" style={{ marginTop: 14, fontSize: '.9rem' }}>No TBR court here yet.</p>; })()}
                <button className="btn btn-blade btn-block" style={{ marginTop: 14 }} onClick={() => { setAdding(true); goPlace(found, true); }}><span className="shine" /><MapPinPlus size={16} aria-hidden="true" />Add a court here</button>
                <button className="link-more" style={{ marginTop: 10 }} onClick={() => setFound(null)}>Close</button>
              </motion.div>
            ) : c ? (
              <motion.div key={c.id} className="card notch" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.3 }}>
                <div className="row between"><span className="tag">{c.indoor ? <><Snowflake size={12} aria-hidden="true" />Indoor</> : <><Sun size={12} aria-hidden="true" />Outdoor</>}</span>{live.includes(c.id) && <span className="row mono blade-c" style={{ gap: 6 }}><span className="live-dot" />Run soon</span>}</div>
                <h2 className="display h2" style={{ marginTop: 12 }}>{c.name}</h2>
                <div className="muted">{[c.area, c.emirate, c.surface].filter(Boolean).join(' · ')}</div>
                {c.kingId ? (
                  <div className="card" style={{ marginTop: 16, background: 'linear-gradient(120deg, rgba(232,196,106,.12), var(--pitch-2))', borderColor: 'rgba(232,196,106,.3)' }}>
                    <div className="row">
                      <motion.div initial={{ rotate: -30, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', delay: 0.2 }}><Crown size={26} color="#e8c46a" aria-hidden="true" /></motion.div>
                      <Link to={`/passport/${c.kingId}`} className="grow row" style={{ flex: 1, gap: 10 }}><Avatar name={c.kingName ?? 'King'} size={40} /><div><div style={{ fontWeight: 700 }}>{myIds.includes(c.kingId) ? 'You hold this court' : c.kingName}</div><div className="mono muted">{c.defenses} defense{c.defenses === 1 ? '' : 's'}</div></div></Link>
                    </div>
                    {me && !myIds.includes(c.kingId) && <button className="btn btn-blade btn-sm btn-block" style={{ marginTop: 12 }} onClick={() => guard(() => sendChallenge({ from: me.id, to: c.kingId!, courtId: c.id, firstTo: 11, message: 'Coming for the crown.' }), 'Challenge sent for the crown')}><Swords size={15} aria-hidden="true" />Challenge for the crown</button>}
                    {c.kingId && myIds.includes(c.kingId) && <p className="muted" style={{ fontSize: '.8rem', marginTop: 10 }}>Defend it: any confirmed 1v1 here is for your crown.</p>}
                  </div>
                ) : <p className="muted" style={{ marginTop: 14, fontSize: '.88rem' }}>No king yet. The first confirmed 1v1 played here crowns one.</p>}
                <div className="mono muted" style={{ margin: '16px 0 6px' }}>Runs here</div>
                {runsAll.filter((r) => r.courtId === c.id).map((r) => <RunRow key={r.id} r={r} c={c} myIds={myIds} me={me?.id} userId={userId} guard={guard} />)}
                {runsAll.filter((r) => r.courtId === c.id).length === 0 && <p className="muted" style={{ fontSize: '.85rem' }}>No runs scheduled. {me && <button className="blade-c" style={{ fontWeight: 600 }} onClick={() => setHost(true)}>Host one</button>}</p>}
                {c.createdBy === userId && <button className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={() => guard(async () => { await deleteCourt(c.id); setSel(null); }, 'Court removed')}><Trash2 size={14} aria-hidden="true" />Remove this court</button>}
              </motion.div>
            ) : (
              <div className="card" style={{ alignSelf: 'start' }}><p className="muted" style={{ fontSize: '.9rem' }}>{courts.length ? 'Tap a court pin to see who holds the crown and what runs are on.' : 'Courts you add appear here for everyone.'}</p></div>
            )}
          </AnimatePresence>
        </div>
      )}

      <section className="section">
        <div className="row between" style={{ marginBottom: 12 }}><h2 className="display h3">All runs</h2></div>
        {rq.loading ? <Loading rows={2} /> : runs.length === 0 ? <Empty title="No runs scheduled yet" text={courts.length ? 'Tap Host to start the first one at any court.' : 'Add a court first, then host a run there.'} /> : (
          <div className="card">{runs.sort((a, b) => a.startsInMin - b.startsInMin).map((r) => <RunRow key={r.id} r={r} c={(cq.data ?? []).find((x) => x.id === r.courtId)} showCourt myIds={myIds} me={me?.id} userId={userId} guard={guard} />)}</div>
        )}
      </section>

      <Sheet open={host} onClose={() => setHost(false)} label="Host a run">
        {me && <HostForm courts={cq.data ?? []} hostId={me.id} defaultCourt={sel ?? undefined} onDone={() => { setHost(false); toast('Run posted'); }} onAddCourt={() => { setHost(false); setAdding(true); setPin(null); setPrefill(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
      </Sheet>
    </div>
  );
}

function RunRow({ r, c, showCourt, myIds, me, userId, guard }: { r: Run; c?: Court; showCourt?: boolean; myIds: string[]; me?: string; userId?: string; guard: (fn: () => Promise<unknown>, ok: string) => Promise<void> }) {
  if (!c) return null;
  const joined = r.players.some((p) => myIds.includes(p));
  const full = r.filled >= r.spots;
  const isHost = myIds.includes(r.hostId);
  return (
    <div className="list-row">
      <div style={{ width: 54, textAlign: 'center' }}><div className="display" style={{ fontSize: '1.05rem' }}>{r.format.split(' ')[0]}</div><div className="mono muted" style={{ fontSize: '.58rem' }}>{r.level}</div></div>
      <div className="grow">
        <div className="ellipsis" style={{ fontWeight: 600 }}>{showCourt ? c.name : r.when}</div>
        <div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{showCourt ? `${r.when} · ` : ''}Host {r.host.split(' ')[0]} · <Users size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-hidden="true" /> {r.filled}/{r.spots}{r.fee ? ` · AED ${r.fee}` : ' · Free'}{r.minRating ? ` · ${r.minRating}+` : ''}</div>
      </div>
      {isHost ? <button className="btn btn-ghost btn-sm" onClick={() => guard(() => cancelRun(r.id), 'Run cancelled')}>Cancel</button> : (
        <motion.button whileTap={{ scale: 0.94 }} className={`btn btn-sm ${joined ? 'btn-chrome' : 'btn-blade'}`} disabled={(!joined && full) || !me} onClick={() => guard(() => (joined ? leaveRun(r.id, r.players.find((p) => myIds.includes(p))!) : joinRun(r.id, me!)), joined ? 'You left the run' : 'You’re in')} aria-label={joined ? `Leave run at ${c.name}` : `Join run at ${c.name}`}>{joined ? 'In ✓' : full ? 'Full' : 'Join'}</motion.button>
      )}
      <span hidden>{userId}</span>
    </div>
  );
}

function HostForm({ courts, hostId, defaultCourt, onDone, onAddCourt }: { courts: Court[]; hostId: string; defaultCourt?: string; onDone: () => void; onAddCourt: () => void }) {
  const [cq, setCq] = useState('');
  const [f, setF] = useState({ court: defaultCourt ?? courts[0]?.id ?? '', at: localInput(new Date(Date.now() + 3 * 3600e3)), spots: '10', fee: '' });
  const [fmt, setFmt] = useState('5v5'); const [lvl, setLvl] = useState('Open'); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async () => {
    setErr('');
    const when = new Date(f.at); if (isNaN(+when) || +when < Date.now() - 600000) return setErr('Pick a start time in the future.');
    const spots = Number(f.spots); if (!spots || spots < 2 || spots > 30) return setErr('Spots must be between 2 and 30.');
    setBusy(true);
    try { await hostRun({ courtId: f.court, hostId, startsAt: when.toISOString(), format: fmt, level: lvl, spots, fee: f.fee ? Number(f.fee) : undefined, minRating: lvl.endsWith('+') ? parseInt(lvl) : undefined }); onDone(); } catch (e) { setErr(friendly((e as Error).message)); setBusy(false); }
  };
  return (
    <div>
      <div className="mono kicker">Host a run</div>
      <h2 className="display h2" style={{ margin: '10px 0 16px' }}>Set the court</h2>
      <div className="col" style={{ gap: 12 }}>
        <Field id="hcq" label="Find the court"><input id="hcq" className="input" type="search" placeholder="Type a court, area or emirate" value={cq} onChange={(e) => {
          const v = e.target.value; setCq(v); const t = v.trim().toLowerCase();
          const hit = t ? courts.find((c) => `${c.name} ${c.area} ${c.emirate}`.toLowerCase().includes(t)) : undefined; if (hit) setF((x) => ({ ...x, court: hit.id }));
        }} /></Field>
        <Field id="hc" label="Court"><select id="hc" className="input" value={f.court} onChange={(e) => setF({ ...f, court: e.target.value })}>{courts.filter((c) => !cq.trim() || `${c.name} ${c.area} ${c.emirate}`.toLowerCase().includes(cq.trim().toLowerCase()) || c.id === f.court).map((c) => <option key={c.id} value={c.id}>{c.name}{c.area ? ` · ${c.area}` : ''}{c.emirate ? `, ${c.emirate}` : ''}</option>)}</select></Field>
        <button type="button" className="link-more" style={{ justifySelf: 'start', textAlign: 'start' }} onClick={onAddCourt}>Court not listed? Search the place on the map and add it</button>
        <Text id="ht" label="Start" type="datetime-local" value={f.at} set={(v) => setF({ ...f, at: v })} />
        <Chips label="Format" options={RUN_FORMATS} value={[fmt]} set={(v) => v.length && setFmt(v[v.length - 1])} />
        <Chips label="Level" options={RUN_LEVELS} value={[lvl]} set={(v) => v.length && setLvl(v[v.length - 1])} />
        <div className="grid g2" style={{ gap: 12 }}><Text id="hs" label="Spots" value={f.spots} set={(v) => setF({ ...f, spots: v })} inputMode="numeric" /><Text id="hf" label="Fee per player (AED)" value={f.fee} set={(v) => setF({ ...f, fee: v })} inputMode="numeric" placeholder="Free" hint="Collected on the court." /></div>
      </div>
      {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
      <button className="btn btn-blade btn-block" style={{ marginTop: 18 }} disabled={busy} onClick={submit}><span className="shine" />{busy ? 'Posting…' : 'Post run'}</button>
    </div>
  );
}

function AddCourt({ onClose, pin, onDone, prefill }: { onClose: () => void; pin: { lat: number; lng: number } | null; onDone: (id: string) => void; prefill: Place | null }) {
  const [f, setF] = useState({ name: '', area: '', emirate: '', surface: '' });
  useEffect(() => { if (prefill) setF((x) => ({ ...x, name: prefill.kind === 'Area' || prefill.kind === 'City' ? x.name : prefill.name.slice(0, 60), area: (prefill.area.split(',')[0] || x.area).trim(), emirate: prefill.emirate ?? x.emirate })); }, [prefill?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [indoor, setIndoor] = useState(false); const [err, setErr] = useState('');
  return (
    <motion.div className="card notch" style={{ alignSelf: 'start' }} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
      <div className="row between"><h2 className="display h3">Add a court</h2><button className="link-more" onClick={onClose}>Cancel</button></div>
      <p className={pin ? 'win-c' : 'muted'} style={{ fontSize: '.86rem', margin: '6px 0 12px' }} role="status">{pin ? (prefill ? `Pin placed at ${prefill.name}. Tap the map to move it onto the exact court.` : 'Pin placed. Tap the map again to move it.') : '1. Search the place in the box on the map, or tap the map where the court is.'}</p>
      <form className="col" style={{ gap: 10 }} onSubmit={async (e) => { e.preventDefault(); setErr(''); if (!pin) return setErr('Tap the map to place the pin first.'); if (!f.name.trim()) return setErr('Name the court.'); if (!f.emirate) return setErr('Pick the emirate.'); try { const r = await addCourt({ name: f.name, area: f.area, emirate: f.emirate, lat: pin.lat, lng: pin.lng, indoor, surface: f.surface }); onDone(r.id); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Text id="ac-n" label="2. Court name" value={f.name} set={(v) => setF({ ...f, name: v })} maxLength={60} required />
        <div className="grid g2" style={{ gap: 10 }}><Pick id="ac-e" label="Emirate" value={f.emirate} set={(v) => setF({ ...f, emirate: v })} options={emirates} placeholder="Choose" required /><Text id="ac-a" label="Area" value={f.area} set={(v) => setF({ ...f, area: v })} /></div>
        <div className="grid g2" style={{ gap: 10 }}><Text id="ac-s" label="Surface" value={f.surface} set={(v) => setF({ ...f, surface: v })} placeholder="Acrylic, hardwood…" /><Pick id="ac-i" label="Type" value={indoor ? 'Indoor' : 'Outdoor'} set={(v) => setIndoor(v === 'Indoor')} options={['Outdoor', 'Indoor']} /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Add to the map</button>
      </form>
    </motion.div>
  );
}
