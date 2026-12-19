import { LOGO } from '../lib/assets';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity, Bell, Building, CalendarDays, ChevronRight, ClipboardCheck, Clapperboard, Flame, Users, Crown, Dumbbell, FileText, GraduationCap, House, Landmark, MapPin, Radar as RadarIcon, Swords, Trophy, UserRound, Warehouse, Zap,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { Role } from '../data/types';
import { useApp } from '../lib/store';
import { Sheet } from './ui';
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

const TABS: Record<Role, Item[]> = {
  player: [
    { to: '/', label: 'Home', Icon: House, end: true }, { to: '/scene', label: 'Scene', Icon: Flame }, { to: '/play', label: 'Play', Icon: Swords },
    { to: '/runs', label: 'Runs', Icon: MapPin }, { to: '/passport/p0', label: 'Passport', Icon: UserRound },
  ],
  parent: [
    { to: '/', label: 'Home', Icon: House, end: true }, { to: '/reports', label: 'Reports', Icon: FileText }, { to: '/coaches', label: 'Coaches', Icon: GraduationCap },
    { to: '/academies', label: 'Academies', Icon: Building }, { to: '/passport/p0', label: 'Passport', Icon: UserRound },
  ],
  coach: [
    { to: '/', label: 'Home', Icon: House, end: true }, { to: '/coach-hq', label: 'Schedule', Icon: CalendarDays }, { to: '/groups', label: 'Groups', Icon: Users },
    { to: '/coach-hq/evaluate', label: 'Evaluate', Icon: ClipboardCheck }, { to: '/studio', label: 'Studio', Icon: Clapperboard },
  ],
  academy: [
    { to: '/', label: 'Home', Icon: House, end: true }, { to: '/academy', label: 'Roster', Icon: Building }, { to: '/studio', label: 'Studio', Icon: Clapperboard },
    { to: '/courts', label: 'Courts', Icon: Warehouse }, { to: '/reports', label: 'Reports', Icon: FileText },
  ],
  scout: [
    { to: '/', label: 'Home', Icon: House, end: true }, { to: '/rankings', label: 'Ranks', Icon: Crown }, { to: '/radar', label: 'Radar', Icon: RadarIcon },
    { to: '/academies', label: 'Academies', Icon: Building }, { to: '/events', label: 'Events', Icon: Trophy },
  ],
  federation: [
    { to: '/', label: 'Home', Icon: House, end: true }, { to: '/radar', label: 'Talent', Icon: RadarIcon }, { to: '/federation', label: 'Console', Icon: Landmark },
    { to: '/events', label: 'Sanction', Icon: Trophy }, { to: '/rankings', label: 'Ranks', Icon: Crown },
  ],
};

const SIDE: { group: string; items: Item[] }[] = [
  { group: 'Play', items: [{ to: '/', label: 'Home', Icon: House, end: true }, { to: '/play', label: '1v1 Challenges', Icon: Swords }, { to: '/runs', label: 'Pickup runs & courts', Icon: MapPin }, { to: '/rankings', label: 'TBR Rankings', Icon: Crown }, { to: '/passport/p0', label: 'My Passport', Icon: UserRound }] },
  { group: 'Community', items: [{ to: '/scene', label: 'The Scene', Icon: Flame }, { to: '/academies', label: 'Academies', Icon: Building }, { to: '/groups', label: 'Hoop groups', Icon: Users }, { to: '/studio', label: 'Studio · post & promote', Icon: Clapperboard }] },
  { group: 'Develop', items: [{ to: '/coaches', label: 'Coach marketplace', Icon: GraduationCap }, { to: '/reports', label: 'Progress reports', Icon: FileText }, { to: '/train', label: 'Training plan', Icon: Activity }, { to: '/coach-hq', label: 'Coach HQ', Icon: CalendarDays }] },
  { group: 'Run', items: [{ to: '/academy', label: 'Academy dashboard', Icon: Building }, { to: '/courts', label: 'Court exchange', Icon: Warehouse }, { to: '/radar', label: 'Talent radar', Icon: RadarIcon }] },
  { group: 'Govern & compete', items: [{ to: '/federation', label: 'Federation console', Icon: Landmark }, { to: '/events', label: 'TBR events', Icon: Trophy }] },
];

function Side() {
  return (
    <nav className="sidebar" aria-label="Main">
      <Link to="/" className="logo" aria-label="TBR home"><img src={LOGO} alt="TBR" /></Link>
      {SIDE.map((g) => (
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
      <p className="muted" style={{ fontSize: '.72rem', padding: '16px 12px 0', lineHeight: 1.5 }}>Preview build. All people, clubs, courts and results are demo data.</p>
    </nav>
  );
}

function Bottom({ role }: { role: Role }) {
  const items = TABS[role];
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
  const { role, setRole, notifications, readAll } = useApp();
  const [roleOpen, setRoleOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();
  const unread = notifications.filter((n) => n.unread).length;
  const roleMeta = ROLES.find((r) => r.id === role)!;

  return (
    <div className="shell">
      <a href="#main" className="sr-only">Skip to content</a>
      <Side />
      <div className="main">
        <header className="topbar">
          <Link to="/" className="brand-mini" aria-label="TBR home"><img src={LOGO} alt="TBR" /></Link>
          <div className="spacer" />
          <button className="role-pill" onClick={() => setRoleOpen(true)} aria-label={`Viewing as ${roleMeta.label}. Switch role`}>
            <span className="swatch" aria-hidden="true" />{roleMeta.label}
          </button>
          <button className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => setBellOpen(true)}>
            <Bell size={20} aria-hidden="true" />{unread > 0 && <span className="dot" />}
          </button>
          <AccountButton />
        </header>
        <main id="main" key={loc.pathname.split('/')[1]}>{children}</main>
      </div>
      <Bottom role={role} />
      <Toasts />

      <Sheet open={roleOpen} onClose={() => setRoleOpen(false)} label="Switch role">
        <div className="mono kicker">One app. Everyone in the game.</div>
        <h2 className="display h2" style={{ margin: '10px 0 16px' }}>View TBR as</h2>
        <div className="col" style={{ gap: 8 }}>
          {ROLES.map((r) => (
            <motion.button key={r.id} whileTap={{ scale: 0.98 }} className="card hover row" style={{ textAlign: 'left', borderColor: r.id === role ? 'var(--blade)' : undefined }}
              onClick={() => { setRole(r.id); setRoleOpen(false); nav('/'); }}>
              <span style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', background: r.id === role ? 'var(--blade)' : 'var(--pitch-3)', flex: 'none', clipPath: 'polygon(14% 0,100% 0,86% 100%,0 100%)' }}><r.Icon size={20} aria-hidden="true" /></span>
              <span className="grow" style={{ flex: 1 }}><strong>{r.label}</strong><br /><span className="muted" style={{ fontSize: '.85rem' }}>{r.blurb}</span></span>
              <ChevronRight size={18} className="muted" aria-hidden="true" />
            </motion.button>
          ))}
        </div>
      </Sheet>

      <Sheet open={bellOpen} onClose={() => { setBellOpen(false); readAll(); }} label="Notifications">
        <div className="row between"><h2 className="display h2">Inbox</h2><button className="link-more" onClick={readAll}>Mark all read</button></div>
        <ul style={{ marginTop: 10 }}>
          {notifications.map((n) => (
            <li key={n.id}>
              <button className="list-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => { setBellOpen(false); readAll(); if (n.to) nav(n.to); }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: n.unread ? 'var(--blade)' : 'transparent', flex: 'none' }} aria-hidden="true" />
                <span className="grow">{n.text}<br /><span className="mono muted">{n.ago} ago</span></span>
                <ChevronRight size={16} className="muted" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
