import { ArrowRight, Building, CalendarDays, Check, Circle, Clapperboard, GraduationCap, MapPin, Radar as RadarIcon, Swords, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OfficialStrip } from '../components/Official';
import { SuggestStrip } from './Find';
import { HoopsCard } from './Hoops';
import { Empty, Loading, PageHead, Provisional, RatingRing, Rise, SectionHead, Stagger, TierTag } from '../components/ui';
import { listBookings, listChallenges, listPendingGames, listRuns, listTrials, listShortlist } from '../lib/api';
import { myActiveAcademy, useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';

type Step = { done: boolean; label: string; to: string };
function Checklist({ steps }: { steps: Step[] }) {
  if (steps.every((s) => s.done)) return null;
  const n = steps.filter((s) => s.done).length;
  return (
    <section className="section">
      <SectionHead title="Get set up" kicker={`${n} of ${steps.length} done`} />
      <div className="card">{steps.map((s) => (
        <Link key={s.label} to={s.to} className="list-row" style={{ opacity: s.done ? 0.55 : 1 }}>
          <span style={{ width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', background: s.done ? '#39d98a' : 'transparent', border: s.done ? 'none' : '1px solid var(--rule-2)', color: '#04140b' }}>{s.done ? <Check size={14} aria-hidden="true" /> : <Circle size={0} aria-hidden="true" />}</span>
          <span className="grow" style={{ textDecoration: s.done ? 'line-through' : 'none' }}>{s.label}</span>{!s.done && <ArrowRight size={16} className="muted" aria-hidden="true" />}
        </Link>))}</div>
    </section>
  );
}

function Tile({ to, Icon, title, text }: { to: string; Icon: typeof Swords; title: string; text: string }) {
  return <Link to={to} className="card hover"><Icon size={22} aria-hidden="true" /><div style={{ fontWeight: 700, marginTop: 10 }}>{title}</div><div className="muted" style={{ fontSize: '.82rem', marginTop: 2 }}>{text}</div></Link>;
}

export default function Home() {
  const { role, profile, players, coach, userId } = useMe();
  const academy = useMe(myActiveAcademy);
  const me = useMyPlayer();
  const first = profile?.displayName.split(' ')[0] ?? '';
  const ids = players.map((p) => p.id);
  const runs = useQuery('runs', listRuns);
  const ch = useQuery(me ? `ch:${ids.join()}` : null, () => listChallenges(ids));
  const pend = useQuery(me ? `pend:${ids.join()}` : null, () => listPendingGames(ids));
  const bk = useQuery(coach ? `bookings:${userId}` : null, listBookings);
  const tr = useQuery(academy ? `trials:${academy.id}` : null, listTrials);
  const sl = useQuery(role === 'scout' ? 'shortlist' : null, listShortlist);
  const nextRuns = (runs.data ?? []).filter((r) => r.startsInMin > -60).sort((a, b) => a.startsInMin - b.startsInMin).slice(0, 3);
  const challenged = (ch.data ?? []).filter((c) => c.status === 'pending' && ids.includes(c.to.id)).length;
  const toConfirm = (pend.data ?? []).filter((g) => g.needsMe).length;

  return (
    <div className="page">
      <PageHead kicker={`${new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}`} title={first} accent="— let's work." />
      <OfficialStrip />

      {(role === 'player' || role === 'parent') && (me ? (
        <Stagger>
          <Rise>
            <Link to={`/passport/${me.id}`} className="card notch row" style={{ gap: 18, alignItems: 'center', marginTop: 18 }}>
              <RatingRing rating={me.rating1v1} size={118} />
              <div className="col" style={{ gap: 6, flex: 1, minWidth: 0 }}>
                <div className="mono kicker">{me.guardianId ? 'Your child' : 'Your Passport'}</div>
                <div className="display ellipsis" style={{ fontSize: '1.4rem' }}>{me.name}</div>
                <div className="row wrap-row" style={{ gap: 6 }}><TierTag rating={me.rating1v1} /><Provisional games={me.games} /></div>
                <div className="muted tnum" style={{ fontSize: '.84rem' }}>{me.wins}–{me.games - me.wins} · {me.emirate ?? 'UAE'}</div>
              </div>
            </Link>
          </Rise>
          {(challenged > 0 || toConfirm > 0) && <Rise><Link to="/play" className="card hover row between" style={{ marginTop: 12, borderColor: 'var(--blade)' }}><span><strong>{[challenged ? `${challenged} challenge${challenged > 1 ? 's' : ''}` : '', toConfirm ? `${toConfirm} result${toConfirm > 1 ? 's' : ''} to confirm` : ''].filter(Boolean).join(' · ')}</strong><br /><span className="muted" style={{ fontSize: '.82rem' }}>Waiting on you</span></span><ArrowRight size={18} aria-hidden="true" /></Link></Rise>}
          <Checklist steps={[
            { done: true, label: 'Create your Passport', to: `/passport/${me.id}` },
            { done: me.games > 0, label: 'Play and confirm your first 1v1', to: '/play' },
            { done: !!me.academyId, label: 'Say where you train', to: `/passport/${me.id}` },
            { done: (ch.data ?? []).length > 0, label: 'Challenge or accept a challenge', to: '/play' },
          ]} />
          <SuggestStrip />
          <section className="section"><SectionHead title="Jump in" />
            <div className="grid g2" style={{ gap: 12 }}>
              <Tile to="/play" Icon={Swords} title="Play 1v1" text="Challenge for rating" />
              <Tile to="/runs" Icon={MapPin} title="Find a run" text="Courts and pickup games" />
              <Tile to="/coaches" Icon={GraduationCap} title="Get coached" text="Request a session" />
              <Tile to="/academies" Icon={Building} title="Academies" text="Trials and friends" />
            </div>
          </section>
        </Stagger>
      ) : <div style={{ marginTop: 18 }}><Empty title="No Passport yet" text="Create one to start your record." action={<Link className="btn btn-blade" to="/">Reload</Link>} /></div>)}

      {role === 'coach' && (
        <Stagger>
          <Rise><div className="grid g2" style={{ gap: 12, marginTop: 18 }}>
            <Link to="/coach-hq" className="card stat hover"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{bk.loading ? '…' : (bk.data ?? []).filter((b) => b.coachId === coach?.id && b.status === 'requested').length}</div><div className="muted">Session requests</div></Link>
            <Link to="/groups" className="card stat hover"><div className="display" style={{ fontSize: '1.8rem' }}>Groups</div><div className="muted">Run a clinic</div></Link>
          </div></Rise>
          <Checklist steps={[{ done: !!coach, label: 'Create your coach profile', to: '/coach-hq' }, { done: !!coach?.bio, label: 'Write a short bio', to: '/coach-hq' }, { done: false, label: 'Post your first clip', to: '/studio' }, { done: false, label: 'Start a group', to: '/groups' }]} />
          <section className="section"><SectionHead title="Your tools" /><div className="grid g2" style={{ gap: 12 }}><Tile to="/coach-hq" Icon={CalendarDays} title="Schedule" text="Requests and clients" /><Tile to="/studio" Icon={Clapperboard} title="Studio" text="Post and promote" /></div></section>
        </Stagger>
      )}

      {role === 'academy' && (
        <Stagger>
          {academy ? <>
            <Rise><div className="grid g2" style={{ gap: 12, marginTop: 18 }}>
              <Link to="/academy" className="card stat hover"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{tr.loading ? '…' : (tr.data ?? []).filter((t) => t.academyId === academy.id && t.status === 'pending').length}</div><div className="muted">Trial requests</div></Link>
              <Link to={`/academies/${academy.id}`} className="card stat hover"><div className="display" style={{ fontSize: '1.4rem' }}>{academy.name}</div><div className="muted">View public page</div></Link>
            </div></Rise>
            <Checklist steps={[{ done: true, label: 'Create your academy page', to: '/academy' }, { done: academy.schedule.length > 0, label: 'Add your weekly schedule', to: '/academy' }, { done: false, label: 'Post your first video', to: '/studio' }, { done: false, label: 'List empty court hours', to: '/courts' }]} />
            <section className="section"><SectionHead title="Your tools" /><div className="grid g2" style={{ gap: 12 }}><Tile to="/academy" Icon={Users} title="Roster" text="Players and attendance" /><Tile to="/studio" Icon={Clapperboard} title="Studio" text="Post and promote" /></div></section>
          </> : <div style={{ marginTop: 18 }}><Empty title="Set up your academy" action={<Link className="btn btn-blade" to="/academy">Create academy page</Link>} /></div>}
        </Stagger>
      )}

      {role === 'scout' && (
        <Stagger>
          <Rise><div className="grid g2" style={{ gap: 12, marginTop: 18 }}><Link to="/radar" className="card stat hover"><div className="display tnum" style={{ fontSize: '1.8rem' }}>{sl.data?.length ?? 0}</div><div className="muted">Shortlisted</div></Link><Link to="/rankings" className="card stat hover"><div className="display" style={{ fontSize: '1.8rem' }}>Ranks</div><div className="muted">See the ladder</div></Link></div></Rise>
          <section className="section"><SectionHead title="Scout" /><div className="grid g2" style={{ gap: 12 }}><Tile to="/radar" Icon={RadarIcon} title="Talent radar" text="Search public Passports" /><Tile to="/events" Icon={Trophy} title="Events" text="Where players compete" /></div></section>
        </Stagger>
      )}

      <HoopsCard />

      <section className="section">
        <SectionHead title="Runs coming up" to="/runs" />
        {runs.loading ? <Loading rows={1} /> : nextRuns.length ? <div className="card">{nextRuns.map((r) => <Link key={r.id} to="/runs" className="list-row"><div style={{ width: 54, textAlign: 'center' }}><div className="display">{r.format.split(' ')[0]}</div></div><div className="grow"><strong>{r.when}</strong><div className="muted" style={{ fontSize: '.78rem' }}>Host {r.host.split(' ')[0]} · {r.filled}/{r.spots}</div></div><ArrowRight size={16} className="muted" aria-hidden="true" /></Link>)}</div> : <Empty title="No runs scheduled yet" text="Host the first one and tell your friends." action={<Link className="btn btn-ghost" to="/runs">Open the map</Link>} />}
      </section>
    </div>
  );
}
