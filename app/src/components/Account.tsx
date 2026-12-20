import { LangSwitch } from './LangSwitch';
import { AccountSafety } from './Safety';
import { LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useMe } from '../lib/me';
import { signOut } from '../lib/supabase';
import { useApp } from '../lib/store';
import { PlayerForm } from './forms';
import { Avatar, Sheet } from './ui';

export function AccountButton() {
  const { profile, email, players, userId, role, activePlayerId, setActivePlayer, isAdmin } = useMe();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const toast = useApp((s) => s.toast);
  const kids = players.filter((p) => p.guardianId === userId);
  return (
    <>
      <button className="icon-btn" aria-label={`Account: ${profile?.displayName ?? ''}`} onClick={() => setOpen(true)} style={{ color: '#39d98a' }}><UserRound size={20} aria-hidden="true" /></button>
      <Sheet open={open} onClose={() => { setOpen(false); setAdding(false); }} label="Account">
        <div className="mono kicker">Your TBR account</div>
        {adding ? (
          <div style={{ marginTop: 12 }}>
            <h2 className="display h2" style={{ marginBottom: 14 }}>Add a child</h2>
            <PlayerForm guardian onDone={(id) => { setActivePlayer(id); setAdding(false); toast('Passport created'); }} />
          </div>
        ) : (
          <div style={{ marginTop: 12 }}>
            <div className="row" style={{ gap: 12 }}><Avatar name={profile?.displayName ?? 'You'} size={48} /><div style={{ minWidth: 0 }}><h2 className="display h2 ellipsis">{profile?.displayName}</h2><p className="muted ellipsis" style={{ fontSize: '.85rem' }}>{email}</p></div></div>
            {(role === 'parent' || kids.length > 0) && (
              <div style={{ marginTop: 18 }}>
                <div className="mono muted" style={{ marginBottom: 8 }}>Children</div>
                <div className="col" style={{ gap: 8 }}>
                  {kids.map((k) => <button key={k.id} className="card hover row between" aria-pressed={k.id === activePlayerId} style={{ borderColor: k.id === activePlayerId ? 'var(--blade)' : undefined, textAlign: 'start' }} onClick={() => { setActivePlayer(k.id); toast(`Viewing ${k.name.split(' ')[0]}`); }}><span>{k.name}</span><span className="muted tnum">{k.age}y</span></button>)}
                  <button className="btn btn-ghost btn-block" onClick={() => setAdding(true)}>Add a child</button>
                </div>
              </div>
            )}
            {isAdmin && <button className="btn btn-blade btn-block" style={{ marginTop: 18 }} onClick={() => { setOpen(false); nav('/hq'); }}><span className="shine" /><ShieldCheck size={16} aria-hidden="true" />Owner dashboard</button>}
            <div style={{ marginTop: 18 }}><div className="mono kicker" style={{ marginBottom: 8 }}>Language</div><LangSwitch /></div>
            <AccountSafety onDeleted={() => setOpen(false)} />
            <button className="btn btn-ghost btn-block" style={{ marginTop: 18 }} onClick={async () => { await signOut(); toast('Signed out'); setOpen(false); }}><LogOut size={16} aria-hidden="true" />Sign out</button>
          </div>
        )}
      </Sheet>
    </>
  );
}
