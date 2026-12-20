import { Wordmark } from './Wordmark';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import type { Role } from '../data/types';
import { friendly, updateProfile } from '../lib/api';
import { useMe } from '../lib/me';
import { LOGO } from '../lib/assets';
import { ROLES } from './Shell';
import { AcademyForm, CoachForm, PlayerForm, ScoutForm } from './forms';
import { ease } from './ui';

const PICKABLE = ROLES.filter((r) => r.id !== 'federation');
const COPY: Record<string, { title: string; sub: string }> = {
  player: { title: 'Your Passport', sub: 'This is the record that follows you. Ratings start at 1200 and move with every confirmed game.' },
  parent: { title: 'Your child’s Passport', sub: 'You manage it until they are 13+. You can add more children later.' },
  coach: { title: 'Your coach profile', sub: 'Players and parents find you here. You are marked “claimed” until TBR verifies your credentials.' },
  academy: { title: 'Your academy page', sub: 'Your public page: trials, schedule, videos and the friends who train with you.' },
  scout: { title: 'Scout profile', sub: 'Search players by rating, age and emirate, and keep a shortlist.' },
};

export function Onboarding() {
  const { userId, profile, players, coach, academies, reload } = useMe();
  const [picked, setPicked] = useState<Role[]>([]);
  const [step, setStep] = useState(-1); // -1 = choosing roles
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');

  const finish = async (roles: Role[]) => {
    setBusy(true);
    try { await updateProfile(userId!, { roles, onboarded: true }); await reload(); }
    catch (x) { setErr(friendly((x as Error).message)); setBusy(false); }
  };
  const next = () => {
    const st = useMe.getState();
    const isDone = (r: Role) => (r === 'player' && st.players.some((p) => p.profileId === st.userId)) || (r === 'coach' && !!st.coach) || (r === 'academy' && st.academies.length > 0);
    const i = picked.findIndex((r, ix) => ix > step && !isDone(r));
    if (i === -1) void finish(picked); else setStep(i);
  };
  const cur = step >= 0 ? picked[step] : undefined;
  // skip forms for things that already exist (e.g. returning mid-onboarding)
  const done = (r: Role) => (r === 'player' && players.some((p) => p.profileId === userId)) || (r === 'coach' && !!coach) || (r === 'academy' && academies.length > 0) || (r === 'parent' && players.some((p) => p.guardianId === userId));

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'var(--void)', overflowY: 'auto' }}>
      <div style={{ width: 'min(560px, 100%)', margin: '0 auto', padding: '28px 20px 60px' }}>
        <div className="row" style={{ gap: 10, alignItems: 'center', marginBottom: 20 }}><img src={LOGO} alt="TBR" style={{ height: 36, width: 'auto' }} /><Wordmark size={19} /></div>
        {cur === undefined ? (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
            <div className="mono kicker">Welcome, {profile?.displayName.split(' ')[0]}</div>
            <h1 className="display h1" style={{ margin: '12px 0 8px' }}>Who's <span className="serif blade-c">stepping in?</span></h1>
            <p className="muted" style={{ marginBottom: 18 }}>Pick everything that applies. A coach who also plays can be both.</p>
            <div className="grid g2">
              {PICKABLE.map((r) => {
                const on = picked.includes(r.id);
                return (
                  <motion.button key={r.id} whileTap={{ scale: 0.97 }} onClick={() => setPicked(on ? picked.filter((x) => x !== r.id) : [...picked, r.id])} aria-pressed={on} className="card hover"
                    style={{ textAlign: 'start', borderColor: on ? 'var(--blade)' : undefined, background: on ? 'linear-gradient(160deg, rgba(227,24,44,.18), var(--pitch) 60%)' : undefined, minHeight: 112, position: 'relative' }}>
                    {on && <Check size={16} aria-hidden="true" style={{ position: 'absolute', top: 12, insetInlineEnd: 12, color: '#ff3b4b' }} />}
                    <r.Icon size={22} aria-hidden="true" color={on ? '#ff3b4b' : undefined} />
                    <div style={{ fontWeight: 700, marginTop: 10 }}>{r.label}</div>
                    <div className="muted" style={{ fontSize: '.78rem', lineHeight: 1.35, marginTop: 2 }}>{r.blurb}</div>
                  </motion.button>
                );
              })}
            </div>
            {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
            <button className="btn btn-blade btn-block" style={{ marginTop: 20 }} disabled={!picked.length || busy} onClick={() => { const i = picked.findIndex((r) => !done(r)); if (i === -1) void finish(picked); else setStep(i); }}>
              <span className="shine" />Continue <ArrowRight size={18} aria-hidden="true" />
            </button>
          </motion.div>
        ) : (
          <motion.div key={cur} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, ease }}>
            <div className="mono kicker">Step {step + 1} of {picked.length}</div>
            <h1 className="display h1" style={{ margin: '12px 0 8px' }}>{COPY[cur].title}</h1>
            <p className="muted" style={{ marginBottom: 18 }}>{COPY[cur].sub}</p>
            {cur === 'player' && <PlayerForm onDone={next} />}
            {cur === 'parent' && <PlayerForm guardian onDone={next} />}
            {cur === 'coach' && <CoachForm onDone={next} />}
            {cur === 'academy' && <AcademyForm onDone={next} />}
            {cur === 'scout' && <ScoutForm onDone={next} />}
            <button className="link-more" style={{ marginTop: 16 }} onClick={() => (step === 0 ? setStep(-1) : setStep(step - 1))}>Back</button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
