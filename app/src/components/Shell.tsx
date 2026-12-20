import { Wordmark } from './Wordmark';
import { LangSwitch } from './LangSwitch';
import { LOGO } from '../lib/assets';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity, Bell, Building, Menu, CalendarDays, ChevronRight, ClipboardCheck, Clapperboard, Flame, Users, Crown, Dumbbell, FileText, GraduationCap, House, Landmark, MapPin, Radar as RadarIcon, Swords, Trophy, UserRound, Warehouse, Zap,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { Role } from '../data/types';
import { useApp } from '../lib/store';
import { ago, loadInbox, updateProfile } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { Loading, Sheet } from './ui';
import { AccountButton } from './Account';

type Item = { to: string; label: string; Icon: typeof House; end?: boolean };

export const ROLES: { id: Role; label: string; blurb: string; Icon: typeof House }[] = [
  { id: 'player', label: 'Player', blurb: 'Build your Passport. Challenge, run, climb.', Icon: Swords },
  { id: 'parent', label: 'Parent', blurb: 'See real progress. Book verified coaches.', Icon: UserRound },
  { id: 'coach', label: 'Coach', blurb: 'Get booked, get paid, evaluate players.', Icon: Dumbbell },
  { id: 'academy', label: 'Academy / Club', blurb: 'Rosters, reports, rent empty court hours.', Icon: Building },
  { id: 'scout', label: 'Scout', blurb: 'Search verified talent across the UAE.', Icon: RadarIcon },
  { id: 'federation', label: 'Federation', blurb: 'Registration, eligibility, national data.', Icon: Landmark },
];

const tabs = (role: Role, me: string): Item[] => {
  const home: Item = { to: '/', label: 'Home', Icon: House, end: true };
  const pass: Item = { to: me ? `/passport/${me}` : '/passport', label: 'Passport', Icon: UserRound };
  const T: Record<Role, Item[]> = {
    player: [home, { to: '/scene', label: 'Scene', Icon: Flame }, { to: '/play', label: 'Play', Icon: Swords }, { to: '/runs', label: 'Runs', Icon: MapPin }, pass],
    parent: [home, { to: '/reports', label: 'Progress', Icon: FileText }, { to: '/coaches', label: 'Coaches', Icon: GraduationCap }, { to: '/academies', label: 'Academies', Icon: Building }, pass],
    coach: [home, { to: '/coach-hq', label: 'Schedule', Icon: CalendarDays }, { to: '/groups', label: 'Groups', Icon: Users }, { to: '/coach-hq/evaluate', label: 'Evaluate', Icon: ClipboardCheck }, { to: '/studio', label: 'Studio', Icon: Clapperboard }],
    academy: [home, { to: '/academy', label: 'Roster', Icon: Building }, { to: '/studio', label: 'Studio', Icon: Clapperboard }, { to: '/courts', label: 'Courts', Icon: Warehouse }, { to: '/events', label: 'Events', Icon: Trophy }],
    scout: [home, { to: '/rankings', label: 'Ranks', Icon: Crown }, { to: '/radar', label: 'Radar', Icon: RadarIcon }, { to: '/academies', label: 'Academies', Icon: Building }, { to: '/events', label: 'Events', Icon: Trophy }],
    federation: [home],
  };
  return T[role];
};

type SideItem = Item & { roles?: Role[] };
const side = (me: string): { group: string; items: SideItem[] }[] => [
  { group: 'Play', items: [{ to: '/', label: 'Home', Icon: House, end: true }, { to: '/play', label: '1v1 challenges', Icon: Swords, roles: ['player', 'parent'] }, { to: '/runs', label: 'Pickup runs and courts', Icon: MapPin }, { to: '/rankings', label: 'TBR rankings', Icon: Crown }, { to: me ? `/passport/${me}` : '/passport', label: 'My Passport', Icon: UserRound, roles: ['player', 'parent'] }] },
  { group: 'Community', items: [{ to: '/scene', label: 'The Scene', Icon: Flame }, { to: '/academies', label: 'Academies', Icon: Building }, { to: '/groups', label: 'Hoop groups', Icon: Users }, { to: '/studio', label: 'Studio · post and promote', Icon: Clapperboard, roles: ['coach', 'academy', 'player'] }] },
  { group: 'Develop', items: [{ to: '/coaches', label: 'Coach marketplace', Icon: GraduationCap }, { to: '/reports', label: 'Progress reports', Icon: FileText, roles: ['player', 'parent'] }, { to: '/train', label: 'Training plan', Icon: Activity, roles: ['player', 'parent'] }, { to: '/coach-hq', label: 'Coach HQ', Icon: CalendarDays, roles: ['coach'] }] },
  { group: 'Run', items: [{ to: '/academy', label: 'Academy dashboard', Icon: Building, roles: ['academy'] }, { to: '/courts', label: 'Court exchange', Icon: Warehouse, roles: ['academy', 'player', 'parent'] }, { to: '/radar', label: 'Talent radar', Icon: RadarIcon, roles: ['scout', 'academy', 'coach'] }, { to: '/events', label: 'Events', Icon: Trophy }] },
];

const groupsFor = (role: Role, me: string) => side(me).map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || i.roles.includes(role)) })).filter((g) => g.items.length);

function Side({ role, me }: { role: Role; me: string }) {
  const groups = groupsFor(role, me);
  return (
    <nav className="sidebar" aria-label="Main">
      <Link to="/" className="logo" aria-label="TBR home"><img src={LOGO} alt="TBR" /><Wordmark size={22} /></Link>
      {groups.map((g) => (
        <div key={g.group}>
          <div className="mono side-label">{g.group}</div>
          {g.items.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="side-hl" className="hl" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                <it.Icon size={18} aria-hidden="true" /><span>{it.label}</span>
              </>)}
            </NavLink>
          ))}
        </div>
      ))}
      <div style={{ flex: 1 }} />
      <p className="muted" style={{ fontSize: '.72rem', padding: '16px 12px 0', lineHeight: 1.5 }}>Early access. Everything here is real: the people, courts and results are the community's own.</p>
    </nav>
  );
}

function Bottom({ role, me }: { role: Role; me: string }) {
  const items = tabs(role, me);
  return (
    <nav className="bottomnav" aria-label="Main">
      {items.map((it, i) => (
        <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `tab${isActive ? ' active' : ''}${i === 2 ? ' center' : ''}`}>
          {({ isActive }) => i === 2 ? (
            <><motion.span className="disc" whileTap={{ scale: 0.9 }}><it.Icon size={24} aria-hidden="true" /></motion.span><span>{it.label}</span></>
          ) : (
            <>{isActive && <motion.span layoutId="tab-bar" className="bar" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
              <motion.span animate={{ y: isActive ? -2 : 0 }}><it.Icon size={22} aria-hidden="true" /></motion.span><span>{it.label}</span></>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function Toasts() {
  const toasts = useApp((s) => s.toasts);
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} className="toast" initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}>
            <span className="ic"><Zap size={16} aria-hidden="true" /></span>{t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { role, setRole, profile, userId, players, coach, academies } = useMe();
  const myPlayer = useMyPlayer();
  const [roleOpen, setRoleOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();
  const myIds = players.map((p) => p.id);
  const inbox = useQuery(`inbox:${userId}:${myIds.join(',')}:${academies.map((a) => a.id).join(',')}:${coach?.id ?? ''}`, () => loadInbox(userId!, myIds, academies.map((a) => a.id), coach?.id), { every: 60000 });
  const items = inbox.data ?? [];
  const roleMeta = ROLES.find((r) => r.id === role)!;
  const mine = ROLES.filter((r) => profile?.roles.includes(r.id));

  return (
    <div className="shell">
      <a href="#main" className="sr-only">Skip to content</a>
      <Side role={role} me={myPlayer?.id ?? ''} />
      <div className="main">
        <header className="topbar">
          <Link to="/" className="brand-mini" aria-label="TBR home"><img src={LOGO} alt="TBR" /><Wordmark size={16} /></Link>
          <div className="spacer" />
          <button className="role-pill" onClick={() => setRoleOpen(true)} aria-label={`Viewing as ${roleMeta.label}. Switch role`}>
            <span className="swatch" aria-hidden="true" />{roleMeta.label.split(' / ')[0]}
          </button>
          <button className="icon-btn" aria-label={`Notifications, ${items.length} waiting`} onClick={() => setBellOpen(true)}>
            <Bell size={20} aria-hidden="true" />{items.length > 0 && <span className="dot" />}
          </button>
          <AccountButton />
          <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setMenuOpen(true)}><Menu size={22} aria-hidden="true" /></button>
        </header>
        <main id="main" key={loc.pathname.split('/')[1]}>{children}</main>
      </div>
      <Bottom role={role} me={myPlayer?.id ?? ''} />
      <Toasts />

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu">
        <h2 className="display h3" style={{ marginBottom: 10 }}>Menu</h2>
        <LangSwitch />
        {groupsFor(role, myPlayer?.id ?? '').map((g) => (
          <div key={g.group}>
            <div className="mono side-label" style={{ padding: '14px 0 6px' }}>{g.group}</div>
            {g.items.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`} style={({ isActive }) => ({ background: isActive ? 'var(--pitch-3)' : undefined })}>
                <it.Icon size={18} aria-hidden="true" /><span>{it.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </Sheet>

      <Sheet open={roleOpen} onClose={() => setRoleOpen(false)} label="Switch role">
        <div className="mono kicker">One app. Everyone in the game.</div>
        <h2 className="display h2" style={{ margin: '10px 0 16px' }}>View TBR as</h2>
        <div className="col" style={{ gap: 8 }}>
          {mine.map((r) => (
            <motion.button key={r.id} whileTap={{ scale: 0.98 }} className="card hover row" style={{ textAlign: 'start', borderColor: r.id === role ? 'var(--blade)' : undefined }}
              onClick={() => { setRole(r.id); setRoleOpen(false); nav('/'); }}>
              <span style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', background: r.id === role ? 'var(--blade)' : 'var(--pitch-3)', flex: 'none', clipPath: 'polygon(14% 0,100% 0,86% 100%,0 100%)' }}><r.Icon size={20} aria-hidden="true" /></span>
              <span className="grow" style={{ flex: 1 }}><strong>{r.label}</strong><br /><span className="muted" style={{ fontSize: '.85rem' }}>{r.blurb}</span></span>
              <ChevronRight size={18} className="muted" aria-hidden="true" />
            </motion.button>
          ))}
        </div>
        <p className="muted" style={{ fontSize: '.8rem', marginTop: 14 }}>Need another role? <button className="link-more" style={{ display: 'inline' }} onClick={() => { setRoleOpen(false); void updateProfile(userId!, { onboarded: false }).then(() => useMe.getState().reload()); }}>Add it here</button>.</p>
      </Sheet>

      <Sheet open={bellOpen} onClose={() => setBellOpen(false)} label="Notifications">
        <h2 className="display h2">Waiting on you</h2>
        {inbox.loading ? <div style={{ marginTop: 10 }}><Loading rows={2} /></div> : items.length === 0 ? (
          <p className="muted" style={{ marginTop: 10 }}>You're all caught up. Challenges, results to confirm, trial requests and bookings show up here.</p>
        ) : (
          <ul style={{ marginTop: 10 }}>
            {items.map((n) => (
              <li key={n.id}>
                <button className="list-row" style={{ width: '100%', textAlign: 'start' }} onClick={() => { setBellOpen(false); nav(n.to); }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--blade)', flex: 'none' }} aria-hidden="true" />
                  <span className="grow">{n.text}{n.at && <><br /><span className="mono muted">{ago(n.at)} ago</span></>}</span>
                  <ChevronRight size={16} className="muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </div>
  );
}
