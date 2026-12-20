import { motion } from 'motion/react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Avatar, Empty, ErrorNote, Loading, PageHead } from '../components/ui';
import { getChallenge, submitGame } from '../lib/api';
import { useMe } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

/** A plain scoreboard. Rating only moves after the other player confirms the score. */
export default function Match() {
  const { id } = useParams();
  const { players } = useMe();
  const nav = useNavigate();
  const toast = useApp((s) => s.toast);
  const q = useQuery(id ? `challenge:${id}` : null, () => getChallenge(id!));
  const [a, setA] = useState(0); const [b, setB] = useState(0);
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [err, setErr] = useState('');

  if (q.loading) return <div className="page"><Loading rows={2} /></div>;
  if (q.error && !q.data) return <div className="page"><ErrorNote msg={q.error} retry={q.reload} /></div>;
  const c = q.data;
  if (!c) return <div className="page"><Empty title="Challenge not found" action={<Link className="btn btn-ghost" to="/play">Back to Play</Link>} /></div>;
  const mineIsFrom = players.some((p) => p.id === c.from.id);
  const me = mineIsFrom ? c.from : c.to, opp = mineIsFrom ? c.to : c.from;
  if (c.status === 'played') return <div className="page"><Empty title="This game is already recorded" action={<Link className="btn btn-ghost" to="/play">Back to Play</Link>} /></div>;
  if (c.status !== 'accepted') return <div className="page"><Empty title="Waiting for the challenge to be accepted" text="You can play once your opponent accepts." action={<Link className="btn btn-ghost" to="/play">Back to Play</Link>} /></div>;

  const valid = a !== b && Math.max(a, b) >= 1;
  const submit = async () => {
    setBusy(true); setErr('');
    try { await submitGame({ challengeId: c.id, courtId: c.courtId, mode: '1v1', home: me.id, away: opp.id, homeScore: a, awayScore: b }); setDone(true); toast('Score sent for confirmation'); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const Btn = ({ side, n }: { side: 'a' | 'b'; n: number }) => (
    <motion.button whileTap={{ scale: 0.92 }} className="btn btn-ghost" style={{ minWidth: 64, minHeight: 56, fontSize: '1.1rem' }} aria-label={`Add ${n} to ${side === 'a' ? me.name : opp.name}`} onClick={() => (side === 'a' ? setA((x) => x + n) : setB((x) => x + n))}>+{n}</motion.button>
  );
  return (
    <div className="page">
      <PageHead kicker={`1v1 · first to ${c.firstTo}`} title={done ? 'Score' : 'Scoreboard'} accent={done ? 'sent' : undefined} sub={done ? `${opp.name.split(' ')[0]} needs to confirm it. Your rating moves once they do.` : 'Tap points as you play, or enter the final score. Both players must agree before ratings change.'} />
      {done ? (
        <div className="card" style={{ textAlign: 'center' }}>
          <div className="display" style={{ fontSize: '2rem' }}>{me.name.split(' ')[0]} <span className="blade-c">{a}–{b}</span> {opp.name.split(' ')[0]}</div>
          <p className="muted" style={{ margin: '10px 0 16px' }}>Waiting for {opp.name} to confirm.</p>
          <button className="btn btn-blade" onClick={() => nav('/play')}>Back to Play</button>
        </div>
      ) : (
        <>
          <div className="grid g2" style={{ gap: 12 }}>
            {[{ p: me, v: a, s: 'a' as const }, { p: opp, v: b, s: 'b' as const }].map(({ p, v, s }) => (
              <div key={p.id} className="card" style={{ textAlign: 'center' }}>
                <Avatar src={p.photo} name={p.name} size={52} ring />
                <div style={{ fontWeight: 700, marginTop: 8 }}>{p.name.split(' ')[0]}</div>
                <motion.div key={v} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="display chrome-text" style={{ fontSize: '4.2rem', lineHeight: 1.1 }} aria-live="polite">{v}</motion.div>
                <div className="row" style={{ gap: 8, justifyContent: 'center' }}><Btn side={s} n={1} /><Btn side={s} n={2} /><Btn side={s} n={3} /></div>
                <button className="icon-btn" style={{ marginTop: 8 }} aria-label={`Take a point off ${p.name}`} onClick={() => (s === 'a' ? setA((x) => Math.max(0, x - 1)) : setB((x) => Math.max(0, x - 1)))}><Minus size={16} aria-hidden="true" /></button>
              </div>
            ))}
          </div>
          {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err}</p>}
          <div className="row" style={{ gap: 10, marginTop: 16 }}>
            <button className="btn btn-ghost" onClick={() => { setA(0); setB(0); }}><RotateCcw size={16} aria-hidden="true" />Reset</button>
            <button className="btn btn-blade" style={{ flex: 1 }} disabled={!valid || busy} onClick={submit}><Plus size={16} aria-hidden="true" />{busy ? 'Sending…' : 'Submit final score'}</button>
          </div>
          {!valid && (a > 0 || b > 0) && a === b && <p className="muted" style={{ marginTop: 10, fontSize: '.84rem' }}>A 1v1 can't end tied.</p>}
        </>
      )}
    </div>
  );
}
