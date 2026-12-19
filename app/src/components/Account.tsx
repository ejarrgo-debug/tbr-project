import { LogOut, Mail, UserRound } from 'lucide-react';
import { useState } from 'react';
import { isLive } from '../lib/integrations';
import { signInWithEmail, signInWithGoogle, signOut, useSession } from '../lib/supabase';
import { useApp } from '../lib/store';
import { Integration, Sheet } from './ui';

export function AccountButton() {
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const toast = useApp((s) => s.toast);
  const label = session ? `Signed in as ${session.user.email}` : 'Sign in';
  return (
    <>
      <button className="icon-btn" aria-label={label} onClick={() => setOpen(true)} style={session ? { color: '#39d98a' } : undefined}><UserRound size={20} aria-hidden="true" /></button>
      <Sheet open={open} onClose={() => { setOpen(false); setSent(false); setErr(''); }} label="Account">
        <div className="mono kicker">Your TBR account</div>
        {session ? (
          <div style={{ marginTop: 12 }}>
            <h2 className="display h2">You're in.</h2>
            <p className="muted" style={{ margin: '8px 0 16px' }}>{session.user.email}</p>
            <button className="btn btn-ghost btn-block" onClick={async () => { await signOut(); toast('Signed out'); setOpen(false); }}><LogOut size={16} aria-hidden="true" />Sign out</button>
          </div>
        ) : !isLive.backend ? (
          <div style={{ marginTop: 12 }}>
            <h2 className="display h2">Sign in</h2>
            <div style={{ marginTop: 14 }}><Integration>Accounts switch on once the database is connected (Supabase keys in <code>.env</code>). Until then you're exploring with demo data.</Integration></div>
          </div>
        ) : sent ? (
          <div style={{ marginTop: 12 }}>
            <h2 className="display h2">Check your email</h2>
            <p className="muted" style={{ marginTop: 8 }}>We sent a sign-in link to {email}. Open it on this device.</p>
          </div>
        ) : (
          <form style={{ marginTop: 12 }} onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await signInWithEmail(email); setSent(true); } catch (x) { setErr((x as Error).message); } }}>
            <h2 className="display h2">Sign in</h2>
            <div className="field" style={{ marginTop: 14 }}>
              <label htmlFor="em-in">Email</label>
              <input id="em-in" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby={err ? 'em-err' : undefined} />
              {err && <span id="em-err" className="blade-c" style={{ fontSize: '.8rem' }}>{err}</span>}
            </div>
            <button className="btn btn-blade btn-block" style={{ marginTop: 14 }} type="submit"><Mail size={16} aria-hidden="true" />Email me a sign-in link</button>
            <button className="btn btn-ghost btn-block" style={{ marginTop: 10 }} type="button" onClick={() => signInWithGoogle().catch((x) => setErr((x as Error).message))}>Continue with Google</button>
          </form>
        )}
      </Sheet>
    </>
  );
}
