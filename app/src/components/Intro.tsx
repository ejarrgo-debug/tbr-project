import { Wordmark } from './Wordmark';
import { LangSwitch } from './LangSwitch';
import { LOGO } from '../lib/assets';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { friendly } from '../lib/api';
import { resetPassword, signInWithEmail, signInWithGoogle, signInWithPassword, signUpWithPassword } from '../lib/supabase';
import { Seg, ease } from './ui';
import { Text } from './forms';

/** Page change: a basketball bounces across the screen (quick, never blocks a tap). */
let firstKey: string | null = null, moved = false;
export function BladeWipe({ k }: { k: string }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  if (firstKey === null) firstKey = k;
  if (k !== firstKey) moved = true;
  if (!moved) return null; // not on the very first page load
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  const from = rtl ? '108vw' : '-12vw', to = rtl ? '-12vw' : '108vw';
  const t = { duration: 0.5, ease: 'linear' as const };
  const times = [0, 0.3, 0.52, 0.7, 0.85, 1];
  return (
    <AnimatePresence>
      <motion.div key={k} className="ball-pass" aria-hidden="true" initial={{ x: from }} animate={{ x: to }} transition={t}>
        <motion.svg viewBox="0 0 24 24" className="ball-pass-ball" initial={{ y: '-26vh', rotate: 0 }}
          animate={{ y: ['-26vh', '0vh', '-11vh', '0vh', '-4vh', '0vh'], rotate: rtl ? -620 : 620 }}
          transition={{ y: { duration: 0.5, times, ease: ['easeIn', 'easeOut', 'easeIn', 'easeOut', 'easeIn'] }, rotate: t }}>
          <circle cx="12" cy="12" r="11" fill="url(#tbr-pass-ball)" />
          <path d="M1 12h22M12 1v22M4.2 4.2c3.6 3.6 3.6 12 0 15.6M19.8 4.2c-3.6 3.6-3.6 12 0 15.6" fill="none" stroke="#2a1405" strokeWidth="1.1" strokeLinecap="round" />
          <defs><radialGradient id="tbr-pass-ball" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ffb86a" /><stop offset=".6" stopColor="#f0711a" /><stop offset="1" stopColor="#b94a08" /></radialGradient></defs>
        </motion.svg>
        <motion.span className="ball-pass-shadow" initial={{ scaleX: 0.3, opacity: 0 }}
          animate={{ scaleX: [0.3, 1.2, 0.55, 1.1, 0.8, 1], opacity: [0, 0.55, 0.2, 0.5, 0.35, 0] }} transition={{ duration: 0.5, times }} />
      </motion.div>
    </AnimatePresence>
  );
}

const GOOGLE = import.meta.env.VITE_GOOGLE_AUTH === '1';

export function Welcome() {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<'lights' | 'form'>(reduce ? 'form' : 'lights');
  const [mode, setMode] = useState<'up' | 'in'>('up');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState(''); const [info, setInfo] = useState(''); const [busy, setBusy] = useState(false); const [agree, setAgree] = useState(false);
  useEffect(() => { if (stage === 'lights') { const t = setTimeout(() => setStage('form'), 2300); return () => clearTimeout(t); } }, [stage]);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setInfo('');
    if (mode === 'up' && !f.name.trim()) return setErr('Enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email address.');
    if (f.password.length < 8) return setErr('Use a password with at least 8 characters.');
    if (mode === 'up' && !agree) return setErr('Please agree to the Terms and Privacy Policy to create an account.');
    setBusy(true);
    try {
      if (mode === 'up') { const r = await signUpWithPassword(f.email.trim(), f.password, f.name.trim()); if (r.needsConfirm) setInfo('Check your email and tap the confirmation link, then come back and sign in.'); }
      else await signInWithPassword(f.email.trim(), f.password);
    } catch (x) { setErr(friendly((x as Error).message)); }
    setBusy(false);
  };
  const link = async () => {
    setErr(''); setInfo('');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter your email first.');
    try { await signInWithEmail(f.email.trim()); setInfo('Sign-in link sent. Open it on this device (it can land in spam).'); } catch (x) { setErr(friendly((x as Error).message)); }
  };
  const forgot = async () => {
    setErr(''); setInfo('');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter your email first.');
    try { await resetPassword(f.email.trim()); setInfo('Password reset link sent.'); } catch (x) { setErr(friendly((x as Error).message)); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 400, background: 'var(--void)', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
      {[18, 82].map((x, i) => (
        <motion.div key={x} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1] }} transition={{ duration: 0.9, delay: 0.2 + i * 0.25, times: [0, 0.2, 0.35, 1] }}
          style={{ position: 'absolute', pointerEvents: 'none', top: -80, left: `${x}%`, width: 520, height: '120%', translate: '-50% 0', background: 'conic-gradient(from 180deg at 50% 0%, transparent 160deg, rgba(233,233,238,.16) 180deg, transparent 200deg)', filter: 'blur(8px)', transform: `rotate(${i ? -14 : 14}deg)`, transformOrigin: '50% 0' }} />
      ))}
      <motion.div aria-hidden="true" initial={{ x: '-130%' }} animate={{ x: '130%' }} transition={{ duration: 0.8, delay: 0.9, ease: [0.76, 0, 0.24, 1] }}
        style={{ position: 'absolute', width: '160%', height: 120, background: 'linear-gradient(90deg, transparent, var(--blade) 30%, var(--blade-hot) 50%, var(--blade) 70%, transparent)', rotate: '-17deg', boxShadow: '0 0 80px var(--blade)' }} />
      <AnimatePresence mode="wait">
        {stage === 'lights' ? (
          <motion.div key="logo" style={{ textAlign: 'center', padding: 24 }} exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }} transition={{ duration: 0.5 }}>
            <motion.img src={LOGO} alt="TBR" style={{ width: 'min(70vw, 360px)', margin: '0 auto' }} initial={{ opacity: 0, scale: 1.4, filter: 'blur(14px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ duration: 0.9, delay: 1.1, ease }} />
            <div style={{ marginTop: 18 }}><Wordmark size={44} animate /></div>
            <motion.p className="display wide" style={{ fontSize: 'clamp(.9rem, 3vw, 1.2rem)', marginTop: 22, letterSpacing: '.08em' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}>
              Prove your game. <span className="blade-c">Build your legacy.</span>
            </motion.p>
          </motion.div>
        ) : (
          <motion.div key="form" style={{ width: 'min(440px, 100%)', padding: '24px 20px', maxHeight: '100dvh', overflowY: 'auto' }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
            <div className="row between" style={{ marginBottom: 22, gap: 12 }}><span className="row" style={{ gap: 10, alignItems: 'center' }}><img src={LOGO} alt="TBR" style={{ height: 40, width: 'auto' }} /><Wordmark size={20} /></span><LangSwitch compact /></div>
            <div className="mono kicker">The operating system for UAE basketball</div>
            <h1 className="display h1" style={{ margin: '12px 0 8px' }}>{mode === 'up' ? <>Step <span className="serif blade-c">in.</span></> : <>Welcome <span className="serif blade-c">back.</span></>}</h1>
            <p className="muted" style={{ marginBottom: 18 }}>One verified record for every player, and everyone in the game plugged into it.</p>
            <Seg value={mode} onChange={(m) => { setMode(m); setErr(''); setInfo(''); }} label="Account" options={[{ v: 'up', l: 'Create account' }, { v: 'in', l: 'Sign in' }]} />
            <form onSubmit={submit} className="col" style={{ gap: 12, marginTop: 16 }} noValidate>
              {mode === 'up' && <Text id="au-name" label="Your name" value={f.name} set={set('name')} autoComplete="name" required />}
              <Text id="au-email" label="Email" type="email" value={f.email} set={set('email')} autoComplete="email" required />
              <Text id="au-pw" label="Password" type="password" value={f.password} set={set('password')} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} required hint={mode === 'up' ? 'At least 8 characters.' : undefined} />
              {mode === 'up' && <label className="row agree-row" style={{ gap: 12, alignItems: 'center', fontSize: '.84rem', cursor: 'pointer', minHeight: 44 }} htmlFor="au-agree">
                <input id="au-agree" type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 22, height: 22, flex: '0 0 22px', margin: 0, accentColor: 'var(--blade)' }} />
                <span className="muted">I agree to the <a href="/terms" className="blade-c">Terms and community rules</a> and the <a href="/privacy" className="blade-c">Privacy Policy</a>. TBR has zero tolerance for abuse.</span>
              </label>}
              {err && <p className="err" role="alert">{err}</p>}
              {info && <p className="win-c" role="status" style={{ fontSize: '.88rem' }}>{info}</p>}
              <button className="btn btn-blade btn-block" disabled={busy} type="submit"><span className="shine" />{busy ? 'One moment…' : mode === 'up' ? 'Create my account' : 'Sign in'}</button>
            </form>
            <div className="row wrap-row" style={{ gap: 14, marginTop: 14, justifyContent: 'center' }}>
              <button className="link-more" type="button" onClick={link}>Email me a sign-in link</button>
              {mode === 'in' && <button className="link-more" type="button" onClick={forgot}>Forgot password</button>}
              {GOOGLE && <button className="link-more" type="button" onClick={() => signInWithGoogle().catch((x) => setErr(friendly((x as Error).message)))}>Continue with Google</button>}
            </div>
            <p className="muted" style={{ fontSize: '.74rem', textAlign: 'center', marginTop: 18 }}>Play fair and keep records honest.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
