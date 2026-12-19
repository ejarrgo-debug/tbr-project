import { motion } from 'motion/react';
import { ArrowUpRight, Building, CalendarDays, Crown, FileText, Flame, GraduationCap, Landmark, Radar, Swords, TrendingUp, Users, Warehouse } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { FriendStack } from '../components/social';
import { GROUPS, authorOf, friendsAt, friendsIn, profileOf } from '../data/social';
import { ACADEMIES, COURTS, EVENTS, ME, PLAYERS, RUNS, court, player } from '../data/mock';
import { nextTier, stakes, tierOf } from '../lib/rating';
import { useApp } from '../lib/store';
import { Avatar, CountUp, DemoFlag, Rise, SectionHead, Sparkline, Stagger, TierTag } from '../components/ui';

function Hero({ kicker, title, accent, sub, children }: { kicker: string; title: string; accent: string; sub: string; children?: React.ReactNode }) {
  return (
    <motion.section className="hero" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
      <motion.div className="slash" initial={{ x: '-60%' }} animate={{ x: '10%' }} transition={{ duration: 1.6, ease: [0.22, 0.8, 0.12, 1] }} />
      <div style={{ position: 'relative' }}>
        <div className="mono kicker">{kicker}</div>
        <h1 className="display h1" style={{ margin: '12px 0 10px' }}>{title} <span className="serif blade-c">{accent}</span></h1>
        <p className="muted" style={{ maxWidth: '52ch' }}>{sub}</p>
        {children}
      </div>
    </motion.section>
  );
}

function QuickGrid({ items }: { items: { to: string; label: string; sub: string; Icon: typeof Swords }[] }) {
  return (
    <Stagger className="grid g2 g4 section">
      {items.map((q) => (
        <Rise key={q.to}>
          <Link to={q.to} className="card hover" style={{ display: 'block', minHeight: 118 }}>
            <q.Icon size={22} color="#ff3b4b" aria-hidden="true" />
            <div style={{ fontWeight: 700, marginTop: 12 }}>{q.label}</div>
            <div className="muted" style={{ fontSize: '.8rem' }}>{q.sub}</div>
            <ArrowUpRight size={16} className="muted" style={{ position: 'absolute', top: 14, right: 14 }} aria-hidden="true" />
          </Link>
        </Rise>
      ))}
    </Stagger>
  );
}

function PlayerHome() {
  const { myRating, myHistory, challenges, respond, toast, friends, posts, joinedGroups, trials } = useApp();
  const nav = useNavigate();
  const nt = nextTier(myRating);
  const t = tierOf(myRating);
  const pending = challenges.find((c) => c.toId === 'p0' && c.status === 'pending');
  const challenger = player(pending?.fromId);
  const live = RUNS.filter((r) => r.startsInMin < 240).slice(0, 4);
  const event = EVENTS.find((e) => e.id === 'e1')!;
  const st = challenger ? stakes(myRating, challenger.rating1v1, ME.games) : null;
  const dubaiRank = PLAYERS.filter((p) => p.emirate === 'Dubai' && p.age <= 18 && p.rating1v1 > myRating).length + 1;

  return (
    <div className="page">
      <motion.section className="hero" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <motion.div className="slash" initial={{ x: '-60%' }} animate={{ x: '10%' }} transition={{ duration: 1.6 }} />
        <div className="grid lg-split" style={{ position: 'relative', gap: 20 }}>
          <div>
            <div className="mono kicker">Friday night · Dubai · 27°C</div>
            <h1 className="display h1" style={{ margin: '12px 0 6px' }}>Run it back, <span className="serif blade-c">Adam.</span></h1>
            <div className="row wrap-row" style={{ gap: 8, marginTop: 14 }}>
              <span className="tag blade"><Flame size={12} aria-hidden="true" />{ME.streak} win streak</span>
              <span className="tag gold"><Crown size={12} aria-hidden="true" />King of The Cage</span>
              <span className="tag">#{dubaiRank} Dubai U18</span>
            </div>
          </div>
          <Link to="/passport/p0" className="card" style={{ background: 'rgba(5,5,7,.55)', display: 'block' }}>
            <div className="row between">
              <div>
                <div className="mono muted">1v1 rating</div>
                <div className="display chrome-text" style={{ fontSize: '3.4rem' }}><CountUp to={myRating} from={myRating - 120} /></div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <TierTag rating={myRating} />
                <div className="win-c" style={{ fontWeight: 700, marginTop: 8 }}><TrendingUp size={14} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> +{myRating - myHistory[0]} this year</div>
              </div>
            </div>
            <Sparkline data={myHistory} h={56} />
            {nt && (<>
              <div className="row between" style={{ fontSize: '.78rem', marginTop: 10 }}><span className="muted">{t.name}</span><span><strong>{nt.min - myRating}</strong> <span className="muted">to {nt.name}</span></span></div>
              <div className="bar-track" style={{ marginTop: 6 }}><motion.div className="bar-fill blade" initial={{ scaleX: 0 }} animate={{ scaleX: (myRating - t.min) / (nt.min - t.min) }} transition={{ duration: 1.2, delay: 0.4 }} /></div>
            </>)}
          </Link>
        </div>
      </motion.section>

      {pending && challenger && st && (
        <motion.section className="section card notch" style={{ borderColor: 'rgba(227,24,44,.5)', background: 'linear-gradient(120deg, rgba(227,24,44,.16), var(--pitch) 55%)' }}
          initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 22 }}>
          <div className="row between wrap-row">
            <div className="row">
              <Avatar name={challenger.name} size={52} ring />
              <div>
                <div className="mono blade-c">Incoming challenge</div>
                <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{challenger.name} <span className="muted tnum">· {challenger.rating1v1}</span></div>
                <div className="muted" style={{ fontSize: '.85rem' }}>{court(pending.courtId)?.name} · {pending.when} · First to {pending.firstTo}</div>
              </div>
            </div>
            <div className="row" style={{ gap: 18 }}>
              <div style={{ textAlign: 'center' }}><div className="win-c display" style={{ fontSize: '1.5rem' }}>+{st.win}</div><div className="mono muted">Win</div></div>
              <div style={{ textAlign: 'center' }}><div className="blade-c display" style={{ fontSize: '1.5rem' }}>{st.loss}</div><div className="mono muted">Loss</div></div>
            </div>
          </div>
          {pending.message && <p className="serif" style={{ fontSize: '1.2rem', margin: '12px 0 0' }}>“{pending.message}”</p>}
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn btn-blade" onClick={() => { respond(pending.id, true); toast('Challenge accepted. The court is set.'); nav(`/match/${pending.id}`); }}><span className="shine" />Accept & go live</button>
            <button className="btn btn-ghost" onClick={() => { respond(pending.id, false); toast('Challenge declined'); }}>Decline</button>
          </div>
        </motion.section>
      )}

      <section className="section">
        <SectionHead title="Runs tonight" to="/runs" more="Court map" kicker="Near you" />
        <div className="hscroll">
          {live.map((r, i) => {
            const c = court(r.courtId)!;
            return (
              <motion.div key={r.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i + 0.2 }}>
                <Link to="/runs" className="card hover" style={{ display: 'block', width: 250 }}>
                  <div className="row between"><span className="tag">{r.format}</span>{r.startsInMin < 60 ? <span className="row mono blade-c" style={{ gap: 6 }}><span className="live-dot" />{r.startsInMin}m</span> : <span className="mono muted">{r.when.split(' ').pop()}</span>}</div>
                  <div style={{ fontWeight: 700, marginTop: 12 }}>{c.name}</div>
                  <div className="muted" style={{ fontSize: '.8rem' }}>{c.area} · {c.indoor ? 'Indoor, AC' : 'Outdoor'}</div>
                  <div className="row between" style={{ marginTop: 12, fontSize: '.8rem' }}><span className="muted">{r.filled}/{r.spots} in</span><span>{r.level}</span></div>
                  <div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${(r.filled / r.spots) * 100}%` }} /></div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <SectionHead title="Your week" to="/scene" more="Open the Scene" kicker="From your circle" />
        <div className="grid md-g2" style={{ gap: 12 }}>
          <div className="card">
            <div className="mono muted">Booked</div>
            {joinedGroups.length === 0 && !trials.some((t) => t.playerId === 'p0') ? <p className="muted" style={{ margin: '8px 0' }}>Nothing booked yet. <Link to="/groups" className="blade-c">Join a coach group</Link> or <Link to="/academies" className="blade-c">book a free trial</Link>.</p> : (<>
              {joinedGroups.map((id) => { const g = GROUPS.find((x) => x.id === id)!; return <Link key={id} to="/groups" className="list-row"><Swords size={16} color="#ff3b4b" aria-hidden="true" /><div className="grow"><strong>{g.title}</strong><div className="muted" style={{ fontSize: '.78rem' }}>{g.when}</div></div></Link>; })}
              {trials.filter((t) => t.playerId === 'p0').map((t) => <Link key={t.id} to={`/academies/${t.academyId}`} className="list-row"><Building size={16} color="#ff3b4b" aria-hidden="true" /><div className="grow"><strong>Trial · {t.academyId && ACADEMIES.find((a) => a.id === t.academyId)?.name}</strong><div className="muted" style={{ fontSize: '.78rem' }}>{t.session} · {t.status}</div></div></Link>)}
            </>)}
          </div>
          <div className="card">
            <div className="mono muted">Friends are playing</div>
            {ACADEMIES.filter((a) => friendsAt(a.id, friends).length && a.id !== ME.academyId).slice(0, 2).map((a) => (
              <Link key={a.id} to={`/academies/${a.id}`} className="list-row" style={{ display: 'block' }}><strong>{a.name}</strong><span className="muted"> · {profileOf(a.id).vibes[0].tag}</span><div style={{ marginTop: 6 }}><FriendStack ids={friendsAt(a.id, friends).map((p) => p.id)} /></div></Link>
            ))}
            {GROUPS.filter((g) => friendsIn(g, friends).length).slice(0, 1).map((g) => (
              <Link key={g.id} to={`/groups?g=${g.id}`} className="list-row" style={{ display: 'block' }}><strong>{g.title}</strong><span className="muted"> · {g.when}</span><div style={{ marginTop: 6 }}><FriendStack ids={friendsIn(g, friends)} suffix="going" /></div></Link>
            ))}
            {posts.filter((p) => !p.sponsored && p.by.kind === 'player' && friends.includes(p.by.id)).slice(0, 1).map((p) => <Link key={p.id} to="/scene" className="list-row"><Flame size={16} color="#ff3b4b" aria-hidden="true" /><div className="grow"><strong>{authorOf(p.by).name}</strong><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>posted “{p.title}”</div></div></Link>)}
          </div>
        </div>
      </section>

      <div className="grid lg-split section" style={{ gap: 16 }}>
        <section>
          <SectionHead title="Kings of the court" to="/runs" kicker="Take a crown" />
          <div className="card">
            {COURTS.filter((c) => c.kingId).slice(0, 5).map((c) => {
              const k = player(c.kingId)!;
              return (
                <Link key={c.id} to={`/passport/${k.id}`} className="list-row">
                  <Crown size={18} color={k.id === 'p0' ? '#e8c46a' : '#9a9ba5'} aria-hidden="true" />
                  <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{c.name}</div><div className="muted ellipsis" style={{ fontSize: '.8rem' }}>{k.id === 'p0' ? 'You' : k.name} · {c.defenses} defenses</div></div>
                  <span className="tnum" style={{ fontWeight: 700 }}>{k.rating1v1}</span>
                </Link>
              );
            })}
          </div>
        </section>
        <section>
          <SectionHead title="Next trial" to="/events" kicker="TBR events" />
          <Link to={`/events/${event.id}`} className="card hover notch" style={{ display: 'block', background: 'radial-gradient(100% 120% at 100% 0%, rgba(227,24,44,.25), var(--pitch) 60%)' }}>
            <span className="tag blade">Qualify at {event.minRating}+</span>
            <div className="display h2" style={{ margin: '14px 0 4px' }}>{event.name}</div>
            <div className="muted">{event.date} · {event.city} · {event.bracket}-player bracket</div>
            <div className="row between" style={{ marginTop: 16 }}>
              <span className={myRating >= event.minRating ? 'win-c' : 'muted'} style={{ fontWeight: 700 }}>{myRating >= event.minRating ? 'You qualify' : `${event.minRating - myRating} rating to qualify`}</span>
              <span className="mono muted">{event.spots - event.entrants} spots left</span>
            </div>
          </Link>
        </section>
      </div>

      <QuickGrid items={[
        { to: '/play', label: 'Call someone out', sub: '1v1, AI-refereed', Icon: Swords },
        { to: '/academies', label: 'Find an academy', sub: 'Vibes, friends, free trials', Icon: Building },
        { to: '/train', label: 'Today’s training', sub: 'Built from your weak spots', Icon: TrendingUp },
        { to: '/groups', label: 'Coach groups', sub: 'Clinics, runs, side-hustle coaches', Icon: Users },
        { to: '/rankings', label: 'TBR Rankings', sub: 'Where you stand', Icon: Crown },
      ]} />
    </div>
  );
}

function RoleHome({ role }: { role: string }) {
  const { registrations } = useApp();
  if (role === 'parent') return (
    <div className="page">
      <Hero kicker="Parent view · Adam Rahimi, 17" title="Is he" accent="getting better?" sub="Yes, and here is the proof. Every number below comes from verified games, coach evaluations and skill tests.">
        <div className="grid g3" style={{ marginTop: 18, gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
          {[['Rating', '+268', 'this year'], ['Skill tests', '4/5', 'personal bests'], ['Attendance', '94%', 'this term']].map(([k, v, s]) => (
            <div key={k} className="stat"><div className="v chrome-text">{v}</div><div className="mono muted k">{k} · {s}</div></div>
          ))}
        </div>
        <div className="row wrap-row" style={{ marginTop: 18 }}><Link to="/reports" className="btn btn-blade"><span className="shine" />December report</Link><Link to="/coaches" className="btn btn-ghost">Book a coach</Link></div>
      </Hero>
      <QuickGrid items={[
        { to: '/reports', label: 'Progress report', sub: 'Monthly, like a report card', Icon: FileText },
        { to: '/passport/p0', label: 'His Passport', sub: 'Verified record', Icon: Users },
        { to: '/coaches', label: 'Verified coaches', sub: 'Pay in app, reviews', Icon: GraduationCap },
        { to: '/events', label: 'Events', sub: 'Safe, sanctioned play', Icon: CalendarDays },
      ]} />
      <section className="section"><SectionHead title="Academies, ranked by proof" kicker="Average player improvement" />
        <div className="card">{[...ACADEMIES].sort((a, b) => b.avgImprovement - a.avgImprovement).map((a, i) => (
          <div key={a.id} className="list-row"><span className={`rank-num${i === 0 ? ' top' : ''}`}>{i + 1}</span><div className="grow"><div style={{ fontWeight: 600 }}>{a.name}</div><div className="muted" style={{ fontSize: '.8rem' }}>{a.emirate} · {a.players} players · AED {a.monthlyFee}/mo</div></div><span className="win-c tnum" style={{ fontWeight: 700 }}>+{a.avgImprovement}%</span></div>
        ))}</div><div style={{ marginTop: 8 }}><DemoFlag /></div>
      </section>
    </div>
  );
  if (role === 'coach') return (
    <div className="page">
      <Hero kicker="Coach HQ · Coach Tarek Salem" title="No more" accent="WhatsApp chaos." sub="Bookings, payments held safely until the session is done, and evaluations that land on each player’s Passport.">
        <div className="grid g3" style={{ marginTop: 18, gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
          {[['This week', 'AED 2,850'], ['Sessions', '14'], ['Rating', '4.9']].map(([k, v]) => <div key={k} className="stat"><div className="v chrome-text">{v}</div><div className="mono muted k">{k}</div></div>)}
        </div>
        <div className="row wrap-row" style={{ marginTop: 18 }}><Link to="/coach-hq" className="btn btn-blade"><span className="shine" />Today’s schedule</Link><Link to="/coach-hq/evaluate" className="btn btn-ghost">Evaluate a player</Link></div>
      </Hero>
      <QuickGrid items={[{ to: '/groups', label: 'Host a group', sub: 'Recruit hoopers near you', Icon: Users }, { to: '/studio', label: 'Studio', sub: 'Post clips, promote', Icon: Flame }, { to: '/coach-hq', label: 'Schedule', sub: '3 sessions today', Icon: CalendarDays }, { to: '/coach-hq/evaluate', label: 'Evaluate', sub: 'Writes to Passport', Icon: FileText }, { to: '/courts', label: 'Rent a court', sub: 'For your sessions', Icon: Warehouse }, { to: '/coaches', label: 'Your listing', sub: 'How parents see you', Icon: GraduationCap }]} />
    </div>
  );
  if (role === 'academy') return (
    <div className="page">
      <Hero kicker="Academy · Northside Hoops Academy" title="Prove your" accent="value." sub="Your roster, attendance, payments and evaluations in one place. Monthly reports go to every parent automatically.">
        <div className="grid g3" style={{ marginTop: 18, gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
          {[['Players', '184'], ['Avg improvement', '+11.4%'], ['Court revenue', 'AED 6.2k']].map(([k, v]) => <div key={k} className="stat"><div className="v chrome-text">{v}</div><div className="mono muted k">{k}</div></div>)}
        </div>
        <div className="row wrap-row" style={{ marginTop: 18 }}><Link to="/academy" className="btn btn-blade"><span className="shine" />Open dashboard</Link><Link to="/courts" className="btn btn-ghost">List empty hours</Link></div>
      </Hero>
      <QuickGrid items={[{ to: '/studio', label: 'Studio', sub: 'Post runs, promote, get trials', Icon: Flame }, { to: '/academies/a1', label: 'Your public profile', sub: 'What players see', Icon: Building }, { to: '/academy', label: 'Roster', sub: 'Attendance & payments', Icon: Users }, { to: '/reports', label: 'Parent reports', sub: 'Auto, monthly', Icon: FileText }, { to: '/courts', label: 'Court exchange', sub: 'Fill dead hours', Icon: Warehouse }, { to: '/radar', label: 'Talent radar', sub: 'Recruit outside your walls', Icon: Radar }]} />
    </div>
  );
  if (role === 'scout') return (
    <div className="page">
      <Hero kicker="Scout · Club recruitment" title="Find the kid" accent="nobody filmed." sub="Search every verified player in the UAE by age, position, rating, emirate and trend. Every stat is AI-tracked or coach-verified.">
        <div className="row wrap-row" style={{ marginTop: 18 }}><Link to="/radar" className="btn btn-blade"><span className="shine" />Open talent radar</Link><Link to="/rankings" className="btn btn-ghost">Rankings</Link></div>
      </Hero>
      <section className="section"><SectionHead title="Fastest risers" to="/radar" kicker="Last 90 days" />
        <div className="card">{[...PLAYERS].filter((p) => p.age <= 18).sort((a, b) => (b.history[11] - b.history[8]) - (a.history[11] - a.history[8])).slice(0, 5).map((p) => (
          <Link key={p.id} to={`/passport/${p.id}`} className="list-row"><Avatar name={p.name} size={40} /><div className="grow"><div style={{ fontWeight: 600 }}>{p.name}</div><div className="muted" style={{ fontSize: '.8rem' }}>{p.age} · {p.position} · {p.emirate}</div></div><span className="win-c tnum" style={{ fontWeight: 700 }}>+{p.history[11] - p.history[8]}</span></Link>
        ))}</div>
      </section>
    </div>
  );
  // federation
  const pending = registrations.filter((r) => r.status === 'pending').length;
  return (
    <div className="page">
      <Hero kicker="Federation console · preview" title="The whole" accent="country, on one map." sub="Official registration, eligibility checks, sanctioning and national talent data, built on verified Passports. This is a proposal for how a federation could plug in; no federation has endorsed TBR.">
        <div className="grid g3" style={{ marginTop: 18, gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
          {[['Verified players', PLAYERS.length.toString()], ['Pending registrations', pending.toString()], ['Academies', ACADEMIES.length.toString()]].map(([k, v]) => <div key={k} className="stat"><div className="v chrome-text">{v}</div><div className="mono muted k">{k}</div></div>)}
        </div>
        <div className="row wrap-row" style={{ marginTop: 18 }}><Link to="/federation" className="btn btn-blade"><span className="shine" />Open console</Link><Link to="/radar" className="btn btn-ghost">National talent</Link></div>
      </Hero>
      <QuickGrid items={[{ to: '/federation', label: 'Registrations', sub: `${pending} waiting`, Icon: Landmark }, { to: '/radar', label: 'Talent data', sub: 'By emirate & age', Icon: Radar }, { to: '/events', label: 'Sanctioning', sub: 'Leagues & events', Icon: CalendarDays }, { to: '/academy', label: 'Academies', sub: 'Licensing view', Icon: Building }]} />
    </div>
  );
}

export default function Home() {
  const role = useApp((s) => s.role);
  return role === 'player' ? <PlayerHome /> : <RoleHome role={role} />;
}
