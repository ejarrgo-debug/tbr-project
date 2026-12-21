import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BladeWipe, Welcome } from './components/Intro';
import { Onboarding } from './components/Onboarding';
import { Shell } from './components/Shell';
import Find from './screens/Find';
import Hoops from './screens/Hoops';
import { usePageMotion, useWebTapFeel } from './components/Motion';
import { ErrorNote, Loading } from './components/ui';
import { startAuth, useMe } from './lib/me';
import type { Role } from './data/types';
import type { ReactNode } from 'react';
import Home from './screens/Home';
import Passport from './screens/Passport';
import Play from './screens/Play';
import Match from './screens/Match';
import Runs from './screens/Runs';
import Rankings from './screens/Rankings';
import Coaches, { CoachProfile } from './screens/Coaches';
import CoachHQ from './screens/CoachHQ';
import Reports from './screens/Reports';
import Train from './screens/Train';
import AcademyDash from './screens/Academy';
import Courts from './screens/Courts';
import TalentRadar from './screens/TalentRadar';
import Events, { EventDetail } from './screens/Events';
import Scene from './screens/Scene';
import Academies, { AcademyProfile } from './screens/Academies';
import Groups from './screens/Groups';
import Studio from './screens/Studio';
import News from './screens/News';
import HQ from './screens/HQ';

// Hash routing for static previews (VITE_HASH_ROUTER=1), clean URLs everywhere else.
const Router = import.meta.env.VITE_HASH_ROUTER === '1' ? HashRouter : BrowserRouter;

// Role-only pages: anyone who opens one without that role is sent home.
function Only({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const role = useMe((s) => s.role);
  return roles.includes(role) ? <>{children}</> : <Navigate to="/" replace />;
}
const PP: Role[] = ['player', 'parent'];
function AdminOnly({ children }: { children: ReactNode }) {
  const isAdmin = useMe((s) => s.isAdmin);
  return isAdmin ? <>{children}</> : <Navigate to="/" replace />;
}

function Routed() {
  const loc = useLocation();
  const section = loc.pathname.split('/')[1] || 'home';
  const pm = usePageMotion();
  useWebTapFeel();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [loc.pathname]);
  return (
    <>
      <BladeWipe k={section} />
      <AnimatePresence mode="wait">
        <motion.div key={loc.pathname} {...pm}>
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/passport" element={<Only roles={PP}><Passport /></Only>} />
            <Route path="/passport/:id" element={<Passport />} />
            <Route path="/play" element={<Only roles={PP}><Play /></Only>} />
            <Route path="/match/:id" element={<Only roles={PP}><Match /></Only>} />
            <Route path="/runs" element={<Runs />} />
            <Route path="/rankings" element={<Rankings />} />
            <Route path="/coaches" element={<Coaches />} />
            <Route path="/coaches/:id" element={<CoachProfile />} />
            <Route path="/coach-hq" element={<Only roles={['coach']}><CoachHQ /></Only>} />
            <Route path="/coach-hq/evaluate" element={<Only roles={['coach']}><CoachHQ evaluate /></Only>} />
            <Route path="/reports" element={<Only roles={PP}><Reports /></Only>} />
            <Route path="/train" element={<Only roles={PP}><Train /></Only>} />
            <Route path="/academy" element={<Only roles={['academy']}><AcademyDash /></Only>} />
            <Route path="/courts" element={<Only roles={['academy', 'player', 'parent']}><Courts /></Only>} />
            <Route path="/radar" element={<Only roles={['scout', 'academy', 'coach']}><TalentRadar /></Only>} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/scene" element={<Scene />} />
            <Route path="/academies" element={<Academies />} />
            <Route path="/academies/:id" element={<AcademyProfile />} />
            <Route path="/groups" element={<Groups />} />
            <Route path="/studio" element={<Only roles={['coach', 'academy', 'player']}><Studio /></Only>} />
            <Route path="/news" element={<News />} />
            <Route path="/find" element={<Find />} />
            <Route path="/hoops" element={<Hoops />} />
            <Route path="/hq" element={<AdminOnly><HQ /></AdminOnly>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function Gate() {
  const { status, error, profile, reload } = useMe();
  useEffect(() => { startAuth(); }, []);
  if (status === 'loading') return <div style={{ maxWidth: 480, margin: '30vh auto', padding: 20 }}><Loading rows={2} label="Signing you in" /></div>;
  if (status === 'error') return <div style={{ maxWidth: 480, margin: '20vh auto', padding: 20 }}><ErrorNote msg={error ?? 'Could not load.'} retry={() => void reload()} /></div>;
  if (status === 'out') return <Welcome />;
  if (!profile?.onboarded) return <Onboarding />;
  return <Shell><Routed /></Shell>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <div className="grain" aria-hidden="true" />
        <Gate />
      </Router>
    </MotionConfig>
  );
}
