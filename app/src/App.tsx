import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes, useLocation } from 'react-router-dom';

// Hash routing for static previews (VITE_HASH_ROUTER=1), clean URLs everywhere else.
const Router = import.meta.env.VITE_HASH_ROUTER === '1' ? HashRouter : BrowserRouter;
import { BladeWipe, Intro } from './components/Intro';
import { Shell } from './components/Shell';
import { useApp } from './lib/store';
import Home from './screens/Home';
import Passport from './screens/Passport';
import Play from './screens/Play';
import Match from './screens/Match';
import Runs from './screens/Runs';
import Rankings from './screens/Rankings';
import Reel from './screens/Reel';
import Coaches, { CoachProfile } from './screens/Coaches';
import CoachHQ from './screens/CoachHQ';
import Reports from './screens/Reports';
import Train from './screens/Train';
import AcademyDash from './screens/Academy';
import Courts from './screens/Courts';
import TalentRadar from './screens/TalentRadar';
import Federation from './screens/Federation';
import Events, { EventDetail } from './screens/Events';
import Scene from './screens/Scene';
import Academies, { AcademyProfile } from './screens/Academies';
import Groups from './screens/Groups';
import Studio from './screens/Studio';

function Routed() {
  const loc = useLocation();
  const section = loc.pathname.split('/')[1] || 'home';
  useEffect(() => { window.scrollTo({ top: 0 }); }, [loc.pathname]);
  return (
    <>
      <BladeWipe k={section} />
      <AnimatePresence mode="wait">
        <motion.div key={loc.pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }} exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.12, 1] }}>
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/passport/:id" element={<Passport />} />
            <Route path="/play" element={<Play />} />
            <Route path="/match/:id" element={<Match />} />
            <Route path="/runs" element={<Runs />} />
            <Route path="/rankings" element={<Rankings />} />
            <Route path="/reel/:id" element={<Reel />} />
            <Route path="/coaches" element={<Coaches />} />
            <Route path="/coaches/:id" element={<CoachProfile />} />
            <Route path="/coach-hq" element={<CoachHQ />} />
            <Route path="/coach-hq/evaluate" element={<CoachHQ evaluate />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/train" element={<Train />} />
            <Route path="/academy" element={<AcademyDash />} />
            <Route path="/courts" element={<Courts />} />
            <Route path="/radar" element={<TalentRadar />} />
            <Route path="/federation" element={<Federation />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/scene" element={<Scene />} />
            <Route path="/academies" element={<Academies />} />
            <Route path="/academies/:id" element={<AcademyProfile />} />
            <Route path="/groups" element={<Groups />} />
            <Route path="/studio" element={<Studio />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

export default function App() {
  const { onboarded, finishOnboarding } = useApp();
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <div className="grain" aria-hidden="true" />
        <Shell><Routed /></Shell>
        <AnimatePresence>{!onboarded && <motion.div key="intro" exit={{ opacity: 0, transition: { duration: 0.5 } }}><Intro onDone={finishOnboarding} /></motion.div>}</AnimatePresence>
      </Router>
    </MotionConfig>
  );
}
