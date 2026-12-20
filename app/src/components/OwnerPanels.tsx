import { useEffect, useState, type ReactNode } from 'react';
import { Activity, Search, Building, CalendarDays, Clapperboard, Dumbbell, Flame, MapPin, Swords, Trophy, UserPlus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminUser, adminUsers, ago, type Overview } from '../lib/api';
import { useQuery } from '../lib/query';
import { LOCALE } from '../i18n';
import { Avatar, Empty, ErrorNote, Loading, Sheet } from './ui';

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

export function OwnerUsers() {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setTerm(q), 300); return () => clearTimeout(t); }, [q]);
  const list = useQuery(`admin-users:${term}`, () => adminUsers(term), { every: 60000 });
  const rows = list.data ?? [];
  return (
    <section>
      <div className="row between wrap-row" style={{ gap: 12, marginBottom: 12, alignItems: 'end' }}>
        <div>
          <h3 className="display h3">All accounts</h3>
          <p className="muted" style={{ fontSize: '.88rem' }}>Tap anyone to see everything: their details, players and children, pages, photos and videos.</p>
        </div>
        <label className="search" style={{ width: 'min(100%, 340px)' }}>
          <Search size={16} aria-hidden="true" />
          <input className="input" type="search" placeholder="Search name or email" aria-label="Search accounts" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      {list.loading && !list.data ? <Loading rows={4} /> : list.error && !list.data ? <ErrorNote msg={list.error} retry={list.reload} /> : rows.length === 0 ? (
        <Empty Icon={UserPlus} title={term ? 'Nobody matches that search' : 'No accounts yet'} text={term ? 'Try part of a name or email.' : 'New sign-ups show up here as they join.'} />
      ) : (<>
        <p className="mono muted" style={{ fontSize: '.7rem', marginBottom: 8 }}>{n(rows.length)} {rows.length === 1 ? 'account' : 'accounts'}{term ? ' found' : ''}</p>
        <ul className="col" style={{ gap: 8 }}>
          {rows.map((u) => (
            <li key={u.id}>
              <button type="button" className="card row owner-user" onClick={() => setOpen(u.id)} aria-label={`Open ${u.name}`}>
                <Avatar name={u.name} size={44} src={u.photo ?? undefined} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <strong style={{ overflowWrap: 'anywhere' }}>{u.name}</strong>{u.is_owner && <span className="official-chip" style={{ marginInlineStart: 8 }}>Owner</span>}
                  <div className="muted" style={{ fontSize: '.8rem', overflowWrap: 'anywhere' }} data-no-tr>{u.email ?? ''}</div>
                  <div className="row wrap-row" style={{ gap: 6, marginTop: 6 }}>
                    {u.onboarded ? u.roles.map((r) => <span key={r} className="tag">{ROLE_ONE[r] ?? r}</span>) : <span className="tag" style={{ color: 'var(--blade)' }}>Setup not finished</span>}
                    {u.emirate && <span className="tag">{u.emirate}</span>}
                  </div>
                </div>
                <div className="mono muted" style={{ fontSize: '.68rem', textAlign: 'end', flex: 'none', lineHeight: 1.6 }}>
                  joined {ago(u.created_at)}<br />{u.last_seen ? `seen ${ago(u.last_seen)}` : 'not seen yet'}<br />{n(u.opens)} opens · {n(u.posts)} posts
                </div>
              </button>
            </li>
          ))}
        </ul>
      </>)}
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Account details">{open && <UserDetail id={open} />}</Sheet>
    </section>
  );
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  if (v === null || v === undefined || v === '') return null;
  return <div className="row between" style={{ gap: 12, padding: '7px 0', borderBottom: '1px solid var(--rule)', fontSize: '.9rem' }}><span className="muted">{k}</span><span style={{ textAlign: 'end', overflowWrap: 'anywhere', minWidth: 0 }}>{v}</span></div>;
}
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

function UserDetail({ id }: { id: string }) {
  const d = useQuery(`admin-user:${id}`, () => adminUser(id));
  if (d.loading && !d.data) return <Loading rows={4} />;
  if (d.error && !d.data) return <ErrorNote msg={d.error} retry={d.reload} />;
  const u = d.data; if (!u) return <p className="muted">Account not found.</p>;
  const photos = [...u.players.map((p) => p.photo && { src: p.photo, label: p.name }), u.coach?.photo && { src: u.coach.photo, label: 'Coach page' }, ...u.academies.map((a) => a.photo && { src: a.photo, label: a.name })].filter(Boolean) as { src: string; label: string }[];
  const top = photos[0]?.src;
  return (
    <div className="col" style={{ gap: 18 }}>
      <div className="row" style={{ gap: 14, alignItems: 'center' }}>
        <Avatar name={u.name} size={64} src={top} ring />
        <div style={{ minWidth: 0 }}>
          <h2 className="display h3" style={{ overflowWrap: 'anywhere' }}>{u.name}</h2>
          <div className="muted" style={{ overflowWrap: 'anywhere' }} data-no-tr>{u.email}</div>
          <div className="row wrap-row" style={{ gap: 6, marginTop: 6 }}>{u.roles.map((r) => <span key={r} className="tag">{ROLE_ONE[r] ?? r}</span>)}{u.is_owner && <span className="official-chip">Owner</span>}</div>
        </div>
      </div>
      <section>
        <div className="bell-head" style={{ marginTop: 0 }}>Account</div>
        <Row k="Joined" v={when(u.created_at)} />
        <Row k="Email confirmed" v={u.email_confirmed_at ? when(u.email_confirmed_at) : 'Not yet'} />
        <Row k="Last sign-in" v={when(u.last_sign_in_at)} />
        <Row k="Last opened the app" v={u.last_seen ? when(u.last_seen) : 'Not yet'} />
        <Row k="App opens" v={`${n(u.opens)} on ${n(u.days_active)} ${u.days_active === 1 ? 'day' : 'days'}`} />
        <Row k="Setup finished" v={u.onboarded ? 'Yes' : 'No'} />
        <Row k="Organization" v={u.organization} />
        <Row k="Courts added" v={u.courts_added ? n(u.courts_added) : null} />
        <Row k="Events created" v={u.events_created ? n(u.events_created) : null} />
      </section>
      {u.players.map((p) => (
        <section key={p.id} className="card">
          <div className="row" style={{ gap: 12, alignItems: 'center', marginBottom: 8 }}>
            <Avatar name={p.name} size={48} src={p.photo ?? undefined} />
            <div style={{ minWidth: 0, flex: 1 }}><strong>{p.name}</strong><div className="muted" style={{ fontSize: '.8rem' }}>{p.is_child ? 'Child, managed by this parent' : 'Their own Passport'} · @{p.handle.replace(/^@/, '')}</div></div>
            <Link to={`/passport/${p.id}`} className="link-more">Passport</Link>
          </div>
          <Row k="Birth date" v={`${new Date(p.birth_date + 'T12:00:00').toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })} · age ${p.age}`} />
          <Row k="Position" v={p.position} />
          <Row k="Height" v={p.height_cm ? `${p.height_cm} cm` : null} />
          <Row k="Emirate" v={p.emirate} />
          <Row k="Nationality" v={p.nationality} />
          <Row k="School" v={p.school} />
          <Row k="1v1 rating" v={`${p.rating} · ${n(p.games)} confirmed games`} />
          <Row k="Academy" v={p.academy ? `${p.academy}${p.academy_confirmed ? ' (confirmed)' : ' (not confirmed yet)'}` : 'None'} />
          <Row k="Passport visible to others" v={p.public ? 'Yes' : 'No, private'} />
        </section>
      ))}
      {u.coach && (
        <section className="card">
          <div className="row" style={{ gap: 12, alignItems: 'center', marginBottom: 8 }}>
            <Avatar name={u.coach.name ?? u.name} size={48} src={u.coach.photo ?? undefined} />
            <div style={{ minWidth: 0, flex: 1 }}><strong>Coach page: {u.coach.name}</strong><div className="muted" style={{ fontSize: '.8rem' }}>{u.coach.headline}</div></div>
            <Link to={`/coaches/${u.coach.id}`} className="link-more">Open</Link>
          </div>
          <Row k="Emirate" v={u.coach.emirate} />
          <Row k="Rate" v={u.coach.rate_aed ? `AED ${u.coach.rate_aed}` : null} />
          <Row k="Years coaching" v={u.coach.years} />
          <Row k="Specialties" v={(u.coach.specialties ?? []).join(', ')} />
          <Row k="Bookings · groups" v={`${n(u.coach.bookings)} · ${n(u.coach.groups)}`} />
          {u.coach.bio && <p className="muted" style={{ marginTop: 8, fontSize: '.88rem', whiteSpace: 'pre-line' }}>{u.coach.bio}</p>}
        </section>
      )}
      {u.academies.map((a) => (
        <section key={a.id} className="card">
          <div className="row" style={{ gap: 12, alignItems: 'center', marginBottom: 8 }}>
            <Avatar name={a.name} size={48} src={a.photo ?? undefined} />
            <div style={{ minWidth: 0, flex: 1 }}><strong>Academy: {a.name}</strong><div className="muted" style={{ fontSize: '.8rem' }}>{[a.area, a.emirate].filter(Boolean).join(', ')}</div></div>
            <Link to={`/academies/${a.id}`} className="link-more">Open</Link>
          </div>
          <Row k="Players · trial requests" v={`${n(a.players)} · ${n(a.trials)}`} />
          <Row k="Licensed" v={a.licensed ? 'Yes' : 'No'} />
        </section>
      ))}
      <section>
        <div className="bell-head">Photos ({photos.length})</div>
        {photos.length === 0 ? <p className="muted">No photos uploaded.</p> : (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
            {photos.map((ph) => <a key={ph.src} href={ph.src} target="_blank" rel="noopener noreferrer" className="owner-photo"><img src={ph.src} alt={`Photo: ${ph.label}`} loading="lazy" /><span>{ph.label}</span></a>)}
          </div>
        )}
      </section>
      <section>
        <div className="bell-head">Posts and videos ({u.posts.length})</div>
        {u.posts.length === 0 ? <p className="muted">Nothing posted.</p> : (
          <ul className="col" style={{ gap: 10 }}>
            {u.posts.map((p) => (
              <li key={p.id} className="card" style={{ padding: 12 }}>
                <div className="row between" style={{ gap: 10 }}><strong style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{p.title}</strong><span className="mono muted" style={{ fontSize: '.68rem', flex: 'none' }}>{p.kind} · {ago(p.created_at)}</span></div>
                {p.caption && <p className="muted" style={{ fontSize: '.86rem', marginTop: 4 }}>{p.caption}</p>}
                {p.video && <video src={p.video} controls preload="metadata" playsInline style={{ width: '100%', maxHeight: 320, marginTop: 8, borderRadius: 6, background: '#000' }} />}
                {p.video_url && <a href={p.video_url} target="_blank" rel="noopener noreferrer" className="link-more" style={{ marginTop: 8, display: 'inline-flex' }} data-no-tr>{p.video_url.replace(/^https:\/\/(www\.)?/, '').slice(0, 48)}</a>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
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
