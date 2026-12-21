import { HoopsBell, useHoopsAlerts } from '../screens/Hoops';
import { FollowBell, useFollowActivity } from './Follow';
import { Celebration, FlightLayer, PullToRefresh, StandingWatcher } from './Motion';
import { Wordmark } from './Wordmark';
import { LangSwitch } from './LangSwitch';
import { LOGO } from '../lib/assets';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity, Bell, Building, Megaphone, Menu, CalendarDays, ChevronRight, ClipboardCheck, Clapperboard, Flame, Users, Crown, Dumbbell, FileText, GraduationCap, House, Landmark, MapPin, Newspaper, Radar as RadarIcon, Search, Swords, Trophy, UserRound, Warehouse, Zap,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { Role } from '../data/types';
import { useApp } from '../lib/store';
import { trackPage, ago, annFor, listActivity, listAnnouncements, loadInbox, updateProfile } from '../lib/api';
import { OfficialBadge } from './Official';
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
const side = (me: string, _admin = false): { group: string; items: SideItem[] }[] => [
  { group: 'Play', items: [{ to: '/', label: 'Home', Icon: House, end: true }, { to: '/play', label: '1v1 challenges', Icon: Swords, roles: ['player', 'parent'] }, { to: '/runs', label: 'Pickup runs and courts', Icon: MapPin }, { to: '/rankings', label: 'TBR rankings', Icon: Crown }, { to: me ? `/passport/${me}` : '/passport', label: 'My Passport', Icon: UserRound, roles: ['player', 'parent'] }] },
  { group: 'Community', items: [{ to: '/hoops', label: 'Hoops today', Icon: Newspaper }, { to: '/find', label: 'Find players', Icon: Search }, { to: '/news', label: 'TBR news', Icon: Megaphone }, { to: '/scene', label: 'The Scene', Icon: Flame }, { to: '/academies', label: 'Academies', Icon: Building }, { to: '/groups', label: 'Hoop groups', Icon: Users }, { to: '/studio', label: 'Studio · post and promote', Icon: Clapperboard, roles: ['coach', 'academy', 'player'] }] },
  { group: 'Develop', items: [{ to: '/coaches', label: 'Coach marketplace', Icon: GraduationCap }, { to: '/reports', label: 'Progress reports', Icon: FileText, roles: ['player', 'parent'] }, { to: '/train', label: 'Training plan', Icon: Activity, roles: ['player', 'parent'] }, { to: '/coach-hq', label: 'Coach HQ', Icon: CalendarDays, roles: ['coach'] }] },
  { group: 'Run', items: [{ to: '/academy', label: 'Academy dashboard', Icon: Building, roles: ['academy'] }, { to: '/courts', label: 'Court exchange', Icon: Warehouse, roles: ['academy', 'player', 'parent'] }, { to: '/radar', label: 'Talent radar', Icon: RadarIcon, roles: ['scout', 'academy', 'coach'] }, { to: '/events', label: 'Events', Icon: Trophy }] },
];

const groupsFor = (role: Role, me: string, admin = false) => side(me, admin).map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || i.roles.includes(role)) })).filter((g) => g.items.length);

function Side({ role, me, admin }: { role: Role; me: string; admin: boolean }) {
  const groups = groupsFor(role, me, admin);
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

/* The active-tab marker is a basketball: it hops to the tab you tap and bounces as it lands */
function TabBall() {
  const reduce = useReducedMotion();
  return (
    <motion.span layoutId="tab-ball" className="tab-ball" aria-hidden="true" transition={{ type: 'spring', stiffness: 520, damping: 34 }}>
      <motion.svg viewBox="0 0 24 24" width="16" height="16" className="ball"
        initial={reduce ? false : { y: -12, rotate: -140 }}
        animate={{ y: [-12, 0, -4, 0], rotate: 0 }}
        transition={{ duration: 0.36, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}>
        <circle cx="12" cy="12" r="11" fill="url(#tbr-ball)" />
        <path d="M1 12h22M12 1v22M4.2 4.2c3.6 3.6 3.6 12 0 15.6M19.8 4.2c-3.6 3.6-3.6 12 0 15.6" fill="none" stroke="#2a1405" strokeWidth="1.3" strokeLinecap="round" />
        <defs><radialGradient id="tbr-ball" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ffb86a" /><stop offset=".6" stopColor="#f0711a" /><stop offset="1" stopColor="#b94a08" /></radialGradient></defs>
      </motion.svg>
      {!reduce && <motion.span className="ball-shadow" initial={{ scaleX: 0.4, opacity: 0 }} animate={{ scaleX: [0.4, 1.15, 0.8, 1], opacity: [0, 0.6, 0.4, 0.5] }} transition={{ duration: 0.36, times: [0, 0.55, 0.8, 1] }} />}
    </motion.span>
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
            <>{isActive && <TabBall />}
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
  const { role, setRole, profile, userId, players, coach, academies, isAdmin } = useMe();
  const myPlayer = useMyPlayer();
  const [roleOpen, setRoleOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => { if (userId) trackPage(loc.pathname); }, [loc.pathname, userId]);
  useEffect(() => {
    // The owner lands on the dashboard when they open the app
    if (isAdmin && loc.pathname === '/' && !sessionStorage.getItem('tbr-owner-landed')) { sessionStorage.setItem('tbr-owner-landed', '1'); nav('/hq', { replace: true }); }
  }, [isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps
  const myIds = players.map((p) => p.id);
  const inbox = useQuery(`inbox:${userId}:${myIds.join(',')}:${academies.map((a) => a.id).join(',')}:${coach?.id ?? ''}`, () => loadInbox(userId!, myIds, academies.map((a) => a.id), coach?.id), { every: 60000 });
  const items = inbox.data ?? [];
  const annQ = useQuery('announcements', () => listAnnouncements(30), { every: 60000 });
  const anns = annFor(annQ.data ?? [], role, myPlayer?.emirate).slice(0, 5);
  const actQ = useQuery(`activity:${userId}`, () => listActivity(userId!, myIds), { every: 90000 });
  const acts = (actQ.data ?? []).slice(0, 8);
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem('tbr-bell-seen') ?? ''; } catch { return ''; } });
  const unseen = anns.filter((a) => a.createdAt > seen).length + acts.filter((a) => a.at > seen).length;
  const hoops = useHoopsAlerts();
  const fa = useFollowActivity(!!userId);
  const follow = fa.data ?? { requests: [], accepted: [], newFollowers: [] };
  const badge = items.length + unseen + hoops.count + follow.requests.length + follow.accepted.filter((a) => a.at > seen).length + follow.newFollowers.filter((a) => a.at > seen).length;
  const openBell = () => { setBellOpen(true); };
  const closeBell = () => { hoops.markSeen(); setBellOpen(false); const now = new Date().toISOString(); try { localStorage.setItem('tbr-bell-seen', now); } catch { /* blocked */ } setSeen(now); };
  const roleMeta = ROLES.find((r) => r.id === role)!;
  const mine = ROLES.filter((r) => profile?.roles.includes(r.id));

  return (
    <div className="shell">
      <a href="#main" className="sr-only">Skip to content</a>
      <Side role={role} me={myPlayer?.id ?? ''} admin={isAdmin} />
      <div className="main">
        <header className="topbar">
          <Link to="/" className="brand-mini" aria-label="TBR home"><img src={LOGO} alt="TBR" /><Wordmark size={16} /></Link>
          <div className="spacer" />
          <button className={`role-pill${mine.length <= 1 ? ' one-role' : ''}`} onClick={() => setRoleOpen(true)} aria-label={`Viewing as ${roleMeta.label}. Switch role`}>
            <span className="swatch" aria-hidden="true" /><roleMeta.Icon size={15} aria-hidden="true" className="role-ic" /><span className="role-label">{roleMeta.label.split(' / ')[0]}</span>
          </button>
          {userId && <NavLink to="/find" className="icon-btn" aria-label="Find players"><Search size={20} aria-hidden="true" /></NavLink>}
          <button className="icon-btn" style={{ position: 'relative' }} aria-label={`Notifications, ${badge} new`} onClick={openBell}>
            <Bell size={20} aria-hidden="true" />{badge > 0 && <span className="bell-badge" aria-hidden="true">{badge > 9 ? '9+' : badge}</span>}
          </button>
          <AccountButton />
          <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setMenuOpen(true)}><Menu size={22} aria-hidden="true" /></button>
        </header>
        <main id="main" key={loc.pathname.split('/')[1]}>{children}</main>
      </div>
      <Bottom role={role} me={myPlayer?.id ?? ''} />
      <Toasts />
      <FlightLayer />
      <Celebration />
      <PullToRefresh />
      {(role === 'player' || role === 'parent') && <StandingWatcher pid={myPlayer?.id} />}

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu">
        <h2 className="display h3" style={{ marginBottom: 10 }}>Menu</h2>
        <LangSwitch />
        {groupsFor(role, myPlayer?.id ?? '', isAdmin).map((g) => (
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

      <Sheet open={bellOpen} onClose={closeBell} label="Notifications">
        <h2 className="display h2">Notifications</h2>
        {anns.length > 0 && (<>
          <div className="bell-head">From Trial by Rim</div>
          <ul>
            {anns.map((a) => (
              <li key={a.id}>
                <button className="list-row" style={{ width: '100%', textAlign: 'start', alignItems: 'flex-start' }} onClick={() => { closeBell(); nav('/news'); }}>
                  <span style={{ width: 8, height: 8, marginTop: 8, borderRadius: '50%', background: a.createdAt > seen ? '#e8c46a' : 'var(--rule-2)', flex: 'none' }} aria-hidden="true" />
                  <span className="grow" style={{ minWidth: 0 }}><OfficialBadge size={12} /><br /><strong>{a.title}</strong><br /><span className="mono muted">{ago(a.createdAt)}</span></span>
                  <ChevronRight size={16} className="muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>)}
        <FollowBell act={follow} onGo={(to) => { closeBell(); nav(to); }} />
        <HoopsBell a={hoops} onGo={(to) => { closeBell(); nav(to); }} />
        <div className="bell-head">Waiting on you</div>
        {inbox.loading ? <Loading rows={2} /> : items.length === 0 ? (
          <p className="muted">You're all caught up. Challenges, results to confirm, trial requests and bookings show up here.</p>
        ) : (
          <ul>
            {items.map((n) => (
              <li key={n.id}>
                <button className="list-row" style={{ width: '100%', textAlign: 'start' }} onClick={() => { closeBell(); nav(n.to); }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--blade)', flex: 'none' }} aria-hidden="true" />
                  <span className="grow">{n.text}{n.at && <><br /><span className="mono muted">{ago(n.at)} ago</span></>}</span>
                  <ChevronRight size={16} className="muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {acts.length > 0 && (<>
          <div className="bell-head">New in the community</div>
          <ul>
            {acts.map((n) => (
              <li key={n.id}>
                <button className="list-row" style={{ width: '100%', textAlign: 'start' }} onClick={() => { closeBell(); nav(n.to); }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: n.at > seen ? 'var(--blade)' : 'var(--rule-2)', flex: 'none' }} aria-hidden="true" />
                  <span className="grow" style={{ minWidth: 0 }}>{n.text}{n.sub && <><br /><span className="muted" style={{ fontSize: '.84rem' }}>{n.sub}</span></>}<br /><span className="mono muted">{ago(n.at)}</span></span>
                  <ChevronRight size={16} className="muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>)}
      </Sheet>
    </div>
  );
}
