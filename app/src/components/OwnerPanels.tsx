import { Activity, Building, CalendarDays, Clapperboard, Dumbbell, Flame, MapPin, Swords, Trophy, UserPlus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ago, type Overview } from '../lib/api';
import { LOCALE } from '../i18n';
import { Avatar, Empty } from './ui';

const n = (v: number | undefined) => (v ?? 0).toLocaleString(LOCALE);

function Kpi({ label, value, sub, accent = false }: { label: string; value: number; sub?: string; accent?: boolean }) {
  return (
    <div className="card owner-kpi" style={accent ? { borderColor: 'rgba(227,24,44,.55)' } : undefined}>
      <div className="mono muted owner-kpi-label">{label}</div>
      <div className="display tnum owner-kpi-value">{n(value)}</div>
      {sub && <div className="muted" style={{ fontSize: '.78rem' }}>{sub}</div>}
    </div>
  );
}

/* 30-day bars: signups (red) and active people (silver), day by day. */
function DayChart({ days }: { days: Overview['by_day'] }) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.signups, d.active)));
  const W = 600, H = 150, bw = W / days.length;
  const label = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
  return (
    <figure className="card" style={{ margin: 0 }}>
      <div className="row between wrap-row" style={{ gap: 10, marginBottom: 10 }}>
        <figcaption className="display h3">Last 30 days</figcaption>
        <div className="row" style={{ gap: 14, fontSize: '.8rem' }}>
          <span className="row" style={{ gap: 6, alignItems: 'center' }}><i className="owner-dot" style={{ background: 'var(--blade)' }} />New accounts</span>
          <span className="row" style={{ gap: 6, alignItems: 'center' }}><i className="owner-dot" style={{ background: 'var(--chrome-2)' }} />People active</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} width="100%" role="img" aria-label={`New accounts and active people per day. Today: ${days.at(-1)?.signups ?? 0} new, ${days.at(-1)?.active ?? 0} active.`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--rule-2)" />
        {days.map((d, i) => {
          const ha = (d.active / max) * (H - 10), hs = (d.signups / max) * (H - 10);
          return (
            <g key={d.day}>
              <title>{`${label(d.day)}: ${d.signups} new, ${d.active} active`}</title>
              <rect x={i * bw + bw * 0.12} y={H - ha} width={bw * 0.38} height={ha} fill="var(--chrome-2)" opacity=".75" rx="1.5" />
              <rect x={i * bw + bw * 0.5} y={H - hs} width={bw * 0.38} height={hs} fill="var(--blade)" rx="1.5" />
            </g>
          );
        })}
        {[0, 14, 29].map((i) => days[i] && <text key={i} x={i * bw + bw / 2} y={H + 16} fill="var(--steel)" fontSize="11" textAnchor={i === 0 ? 'start' : i === 29 ? 'end' : 'middle'}>{label(days[i].day)}</text>)}
      </svg>
    </figure>
  );
}

function Bars({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  const total = rows.reduce((a, r) => a + r[1], 0);
  return (
    <section className="card">
      <h3 className="display h3" style={{ marginBottom: 12 }}>{title}</h3>
      {rows.length === 0 ? <p className="muted">{empty}</p> : (
        <ul className="col" style={{ gap: 10 }}>
          {rows.map(([k, v]) => (
            <li key={k}>
              <div className="row between" style={{ fontSize: '.88rem', gap: 10 }}><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{k}</span><span className="tnum muted">{n(v)} · {Math.round((v / Math.max(1, total)) * 100)}%</span></div>
              <div className="owner-bar"><span style={{ width: `${(v / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const ROLE_LABEL: Record<string, string> = { player: 'Players', parent: 'Parents', coach: 'Coaches', academy: 'Academies / clubs', scout: 'Scouts', federation: 'Federation' };
const ROLE_ONE: Record<string, string> = { player: 'Player', parent: 'Parent', coach: 'Coach', academy: 'Academy', scout: 'Scout', federation: 'Federation' };
const PAGE_LABEL: Record<string, string> = { '/': 'Home', '/scene': 'The Scene', '/play': '1v1 challenges', '/runs': 'Runs and courts', '/rankings': 'Rankings', '/passport': 'Passports', '/academies': 'Academies', '/coaches': 'Coaches', '/groups': 'Hoop groups', '/studio': 'Studio', '/events': 'Events', '/news': 'TBR news', '/reports': 'Progress reports', '/train': 'Training plan', '/courts': 'Court exchange', '/radar': 'Talent radar', '/academy': 'Academy dashboard', '/coach-hq': 'Coach schedule', '/coach-hq/evaluate': 'Evaluations', '/match': 'Live matches', '/hq': 'TBR HQ (you)' };

export function OwnerOverview({ o }: { o: Overview }) {
  const t = o.totals;
  const content: [string, number, typeof Users][] = [
    ['Players', t.players, Users], ['Children (by parents)', t.children, Users], ['Coaches', t.coaches, Dumbbell], ['Academies', t.academies, Building],
    ['Courts on the map', t.courts, MapPin], ['Pickup runs', t.runs, MapPin], ['Run sign-ups', t.run_joins, MapPin], ['1v1 challenges', t.challenges, Swords],
    ['Confirmed games', t.games, Swords], ['Games waiting', t.games_pending, Swords], ['Posts', t.posts, Flame], ['Videos', t.videos, Clapperboard],
    ['Events', t.events, Trophy], ['Event entries', t.event_entries, Trophy], ['Coach groups', t.groups, CalendarDays], ['Group joins', t.group_joins, CalendarDays],
    ['Trial requests', t.trials, Building], ['Coach bookings', t.bookings, Dumbbell], ['Evaluations', t.evaluations, Activity], ['Friendships', t.friendships, Users],
    ['Follows', t.follows, Users], ['Profile photos', t.photos, Users], ['Your announcements', t.announcements, Flame],
  ];
  return (
    <div className="col" style={{ gap: 22 }}>
      <section aria-label="People">
        <div className="grid owner-kpis">
          <Kpi label="Total accounts" value={t.users} sub={`${n(t.onboarded)} finished setup`} accent />
          <Kpi label="New today" value={o.new_users.today} sub={`${n(o.new_users.d7)} this week · ${n(o.new_users.d30)} this month`} />
          <Kpi label="Active today" value={o.active.today} sub={`${n(o.active.opens_today)} app opens today`} />
          <Kpi label="Active this week" value={o.active.d7} sub={`${n(o.active.d30)} this month`} />
        </div>
      </section>
      <DayChart days={o.by_day} />
      <div className="grid owner-two">
        <Bars title="Who signed up as" rows={Object.entries(o.roles).sort((a, b) => b[1] - a[1]).map(([k, v]) => [ROLE_LABEL[k] ?? k, v])} empty="Nobody has finished setup yet." />
        <Bars title="Players by emirate" rows={Object.entries(o.emirates).sort((a, b) => b[1] - a[1])} empty="No players yet." />
      </div>
      <Bars title="Most used parts of the app · 30 days" rows={o.pages.map((p) => [PAGE_LABEL[p.path] ?? p.path, p.views])} empty="Page visits start counting from today." />
      <section>
        <h3 className="display h3" style={{ marginBottom: 12 }}>Everything in TBR</h3>
        <div className="grid owner-content">
          {content.map(([l, v, I]) => (
            <div key={l} className="card row" style={{ gap: 10, alignItems: 'center', padding: 12 }}>
              <I size={16} className="muted" aria-hidden="true" style={{ flex: 'none' }} />
              <span className="grow" style={{ minWidth: 0, flex: 1, fontSize: '.86rem' }}>{l}</span>
              <strong className="tnum">{n(v)}</strong>
            </div>
          ))}
        </div>
      </section>
      <p className="muted mono" style={{ fontSize: '.7rem' }}>Updated {ago(o.generated_at)} ago · refreshes every minute · times in UAE time</p>
    </div>
  );
}

export function OwnerUsers({ o }: { o: Overview }) {
  if (!o.recent_users.length) return <Empty Icon={UserPlus} title="No accounts yet" text="New sign-ups show up here as they join." />;
  return (
    <section>
      <h3 className="display h3" style={{ marginBottom: 6 }}>Newest accounts</h3>
      <p className="muted" style={{ marginBottom: 12, fontSize: '.88rem' }}>The latest 25 people to join, what they signed up as, and when they last opened the app.</p>
      <ul className="col" style={{ gap: 8 }}>
        {o.recent_users.map((u, i) => (
          <li key={i} className="card row" style={{ gap: 12, alignItems: 'center', padding: 12 }}>
            <Avatar name={u.name} size={40} />
            <div className="grow" style={{ minWidth: 0, flex: 1 }}>
              <strong style={{ overflowWrap: 'anywhere' }}>{u.name}</strong>
              <div className="muted" style={{ fontSize: '.8rem', overflowWrap: 'anywhere' }} data-no-tr>{u.email ?? ''}</div>
              <div className="row wrap-row" style={{ gap: 6, marginTop: 6 }}>
                {u.onboarded ? u.roles.map((r) => <span key={r} className="tag">{ROLE_ONE[r] ?? r}</span>) : <span className="tag" style={{ color: 'var(--blade)' }}>Setup not finished</span>}
              </div>
            </div>
            <div className="mono muted" style={{ fontSize: '.7rem', textAlign: 'end', flex: 'none' }}>
              joined {ago(u.created_at)}<br />{u.last_seen ? `seen ${ago(u.last_seen)}` : 'not seen yet'}<br />{n(u.opens)} opens
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FEED_LABEL: Record<string, string> = { signup: 'New account', run: 'Run posted', game: 'Game confirmed', post: 'Post', event: 'Event created', group: 'Coach group', trial: 'Trial', academy: 'Academy added' };
export function OwnerActivity({ o }: { o: Overview }) {
  return (
    <div className="grid owner-two" style={{ alignItems: 'start' }}>
      <section className="card">
        <h3 className="display h3" style={{ marginBottom: 12 }}>Latest activity</h3>
        {o.feed.length === 0 ? <p className="muted">Nothing yet. Everything people do shows up here.</p> : (
          <ul className="col" style={{ gap: 10 }}>
            {o.feed.map((f, i) => (
              <li key={i} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                <span className="owner-dot" style={{ marginTop: 7, background: f.kind === 'signup' ? 'var(--blade)' : 'var(--chrome-2)' }} aria-hidden="true" />
                <div className="grow" style={{ minWidth: 0, flex: 1 }}>
                  <span className="mono muted" style={{ fontSize: '.66rem', letterSpacing: '.1em', textTransform: 'uppercase' }}>{FEED_LABEL[f.kind] ?? f.kind}</span>
                  <div style={{ overflowWrap: 'anywhere' }}>{f.text}</div>
                </div>
                <span className="mono muted" style={{ fontSize: '.7rem', flex: 'none' }}>{ago(f.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card">
        <h3 className="display h3" style={{ marginBottom: 12 }}>Top players</h3>
        {o.top_players.length === 0 ? <p className="muted">No players yet.</p> : (
          <ol className="col" style={{ gap: 8 }}>
            {o.top_players.map((p, i) => (
              <li key={p.id}>
                <Link to={`/passport/${p.id}`} className="list-row" style={{ gap: 10 }}>
                  <span className="display tnum muted" style={{ width: 22 }}>{i + 1}</span>
                  <span className="grow" style={{ minWidth: 0, flex: 1 }}><strong>{p.name}</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>{[p.position, p.emirate, `${p.games} games`].filter(Boolean).join(' · ')}</span></span>
                  <span className="display tnum">{p.rating}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
