import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorNote, Loading, PageHead } from '../components/ui';
import { BASICS, DRILLS, SKILL_LABELS } from '../data/content';
import type { Skills } from '../data/types';
import { getPlayerDetail } from '../lib/api';
import { useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';

const key = (pid: string) => `tbr.train.${pid}.${new Date().toISOString().slice(0, 10)}`;
const read = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) ?? '[]'); } catch { return []; } };

/** Built from the player's weakest coach-scored skills. With no evaluations yet, it's a basics session. */
export default function Train() {
  const me = useMyPlayer();
  const q = useQuery(me ? `passport:${me.id}` : null, () => getPlayerDetail(me!.id));
  const [done, setDone] = useState<string[]>(() => (me ? read(key(me.id)) : []));
  if (!me) return <div className="page"><PageHead kicker="Training plan" title="Your" accent="plan." /><Empty title="No Passport yet" action={<Link className="btn btn-blade" to="/">Go home</Link>} /></div>;
  if (q.loading) return <div className="page"><Loading rows={3} /></div>;
  if (q.error && !q.data) return <div className="page"><ErrorNote msg={q.error} retry={q.reload} /></div>;
  const sk = q.data?.skills;
  const weak = sk ? (Object.entries(sk) as [keyof Skills, number][]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([k]) => k) : [];
  const plan = sk ? weak.flatMap((k) => DRILLS[k].map((d) => ({ ...d, tag: SKILL_LABELS[k] }))) : BASICS.map((d) => ({ ...d, tag: 'Basics' }));
  const total = plan.reduce((a, d) => a + d.mins, 0);
  const toggle = (n: string) => { const next = done.includes(n) ? done.filter((x) => x !== n) : [...done, n]; setDone(next); try { localStorage.setItem(key(me.id), JSON.stringify(next)); } catch { /* storage blocked */ } };
  const pct = plan.length ? done.filter((n) => plan.some((d) => d.name === n)).length / plan.length : 0;
  return (
    <div className="page">
      <PageHead kicker="Training plan" title="Today's" accent="session." sub={sk ? `Built from your weakest coach-scored skills: ${weak.map((k) => SKILL_LABELS[k]).join(', ')}. About ${total} minutes.` : `A basics session, about ${total} minutes. Once a coach evaluates you, this becomes a plan built around your weakest skills.`} />
      <div className="bar-track" style={{ margin: '16px 0' }} aria-label={`${Math.round(pct * 100)}% done`}><motion.div className="bar-fill blade" initial={false} animate={{ scaleX: pct }} /></div>
      <div className="col" style={{ gap: 10 }}>
        {plan.map((d) => { const on = done.includes(d.name); return (
          <motion.button key={d.name} whileTap={{ scale: 0.98 }} className="card hover row" style={{ textAlign: 'start', gap: 14, borderColor: on ? '#39d98a' : undefined, opacity: on ? 0.7 : 1 }} aria-pressed={on} onClick={() => toggle(d.name)}>
            <span style={{ width: 34, height: 34, borderRadius: '50%', display: 'grid', placeItems: 'center', flex: 'none', background: on ? '#39d98a' : 'var(--pitch-3)', color: on ? '#04140b' : undefined }}>{on ? <Check size={18} aria-hidden="true" /> : <span className="mono">{d.mins}'</span>}</span>
            <span style={{ flex: 1 }}><strong>{d.name}</strong> <span className="tag" style={{ marginInlineStart: 6 }}>{d.tag}</span><br /><span className="muted" style={{ fontSize: '.84rem' }}>{d.detail}</span></span>
          </motion.button>); })}
      </div>
      {!sk && <div style={{ marginTop: 20 }}><Link to="/coaches" className="btn btn-blade">Find a coach to evaluate you</Link></div>}
    </div>
  );
}
