import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Newspaper, Radio, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ago } from '../lib/api';
import { lastNight, liveGames, loadNews, loadScores, tipoff, upcoming, type Game, type Story } from '../lib/hoops';
import { useQuery } from '../lib/query';
import { Empty, ErrorNote, Loading, PageHead, Seg } from '../components/ui';

/* One game, scoreboard style */
export function GameCard({ g, i = 0, compact = false }: { g: Game; i?: number; compact?: boolean }) {
  const row = (t: Game['home'], won: boolean) => (
    <div className={`sb-team${g.state === 'post' && !won ? ' lost' : ''}`}>
      {t.logo ? <img src={t.logo} alt="" width={26} height={26} loading="lazy" /> : <span className="sb-dot" aria-hidden="true" />}
      <span className="sb-abbr">{t.abbr}</span>
      {!compact && t.record && <span className="sb-rec">{t.record}</span>}
      <span className="sb-score tnum">{g.state === 'pre' ? '' : t.score ?? ''}</span>
    </div>
  );
  const label = g.state === 'in' ? g.status : g.state === 'post' ? 'Final' : tipoff(g.start);
  const body = (
    <>
      <div className={`sb-status${g.state === 'in' ? ' live' : ''}`}>{g.state === 'in' && <span className="live-dot" aria-hidden="true" />}{label}</div>
      {row(g.away, !!g.away.winner)}
      {row(g.home, !!g.home.winner)}
    </>
  );
  const aria = `${g.away.name} ${g.away.score ?? ''} at ${g.home.name} ${g.home.score ?? ''}, ${label}`;
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }} className={`scoreboard${compact ? ' compact' : ''}`}>
      {g.url ? <a href={g.url} target="_blank" rel="noopener noreferrer" aria-label={`${aria}. Opens the game on ESPN`}>{body}</a> : <div aria-label={aria}>{body}</div>}
    </motion.li>
  );
}

/* One headline */
export function StoryCard({ s, i = 0, big = false }: { s: Story; i?: number; big?: boolean }) {
  return (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }}>
      <a className={`card hover story${big ? ' big' : ''}`} href={s.url} target="_blank" rel="noopener noreferrer">
        {s.image && <span className="story-img"><img src={s.image} alt="" loading="lazy" onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }} /></span>}
        <span className="story-body">
          <span className="story-meta"><span className={`story-tag t-${s.tag.toLowerCase()}`}>{s.tag}</span>{s.source} · {ago(s.at)}</span>
          <strong className="story-title">{s.title}</strong>
          {s.summary && <span className="story-sum">{s.summary}</span>}
          <span className="story-more">Read on {s.source} <ExternalLink size={12} aria-hidden="true" /></span>
        </span>
      </a>
    </motion.li>
  );
}

export default function Hoops() {
  const [tab, setTab] = useState<'scores' | 'NBA' | 'Europe' | 'World'>('scores');
  const sc = useQuery('hoops:scores', loadScores, { every: 60000 });
  const nw = useQuery('hoops:news', loadNews, { every: 15 * 60000 });
  useEffect(() => { try { localStorage.setItem('tbr-hoops-seen', new Date().toISOString()); } catch { /* ignore */ } }, []);
  const live = liveGames(sc.data), done = lastNight(sc.data), next = upcoming(sc.data);
  const stories = (nw.data ?? []).filter((s) => s.tag === tab);
  return (
    <div className="page">
      <PageHead kicker="Every day" title="Hoops" accent="today" sub="Last night's NBA scores, live games and the latest basketball news from the NBA, Europe and the world." />
      <Seg value={tab} onChange={setTab} label="Show" options={[{ v: 'scores', l: 'Scores' }, { v: 'NBA', l: 'NBA news' }, { v: 'Europe', l: 'Europe' }, { v: 'World', l: 'World' }]} />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {tab === 'scores' ? (
            sc.loading ? <div className="section"><Loading rows={3} label="Loading scores" /></div>
              : sc.error ? <div className="section"><ErrorNote msg="Scores are unavailable right now. Try again in a minute." /></div>
              : <>
                {live.length > 0 && <section className="section"><h2 className="display h3 row" style={{ gap: 8, marginBottom: 10 }}><Radio size={18} aria-hidden="true" className="blade-c" />Live now</h2><ul className="sb-grid">{live.map((g, i) => <GameCard key={g.id} g={g} i={i} />)}</ul></section>}
                <section className="section"><h2 className="display h3 row" style={{ gap: 8, marginBottom: 10 }}><Trophy size={18} aria-hidden="true" style={{ color: 'var(--gold, #e8c46a)' }} />Last night in the NBA</h2>
                  {done.length ? <ul className="sb-grid">{done.map((g, i) => <GameCard key={g.id} g={g} i={i} />)}</ul> : <Empty Icon={Trophy} title="No finished games yet" text="Results show here once games end." />}
                </section>
                {next.length > 0 && <section className="section"><h2 className="display h3" style={{ marginBottom: 10 }}>Coming up</h2><p className="muted" style={{ fontSize: '.82rem', marginTop: -6, marginBottom: 10 }}>Tip-off times are in your time zone.</p><ul className="sb-grid">{next.map((g, i) => <GameCard key={g.id} g={g} i={i} />)}</ul></section>}
                <p className="muted" style={{ fontSize: '.75rem', marginTop: 18 }}>Scores from ESPN. Tap a game for the full box score.</p>
              </>
          ) : (
            nw.loading ? <div className="section"><Loading rows={4} label="Loading news" /></div>
              : nw.error ? <div className="section"><ErrorNote msg="News is unavailable right now. Try again in a minute." /></div>
              : stories.length === 0 ? <div className="section"><Empty Icon={Newspaper} title="No stories right now" text="Check back soon. News updates every 15 minutes." /></div>
              : <section className="section"><ul className="col" style={{ gap: 10 }}>{stories.map((s, i) => <StoryCard key={s.id} s={s} i={i} big={i === 0} />)}</ul>
                <p className="muted" style={{ fontSize: '.75rem', marginTop: 14 }}>Headlines link to the original stories on {[...new Set(stories.map((s) => s.source))].join(', ')}.</p></section>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* Card on Home: live or last night's scores in a strip, plus the top 3 stories */
export function HoopsCard() {
  const sc = useQuery('hoops:scores', loadScores, { every: 60000 });
  const nw = useQuery('hoops:news', loadNews, { every: 15 * 60000 });
  const live = liveGames(sc.data);
  const games = live.length ? live : lastNight(sc.data);
  const top = (nw.data ?? []).slice(0, 3);
  if (sc.error && nw.error) return null;
  return (
    <section className="section">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <h2 className="display h3">Hoops <span className="serif blade-c">today</span></h2>
        <Link to="/hoops" className="link-more">All scores and news</Link>
      </div>
      {games.length > 0 && <>
        <div className="mono kicker" style={{ marginBottom: 8 }}>{live.length ? 'Live now' : 'Last night in the NBA'}</div>
        <ul className="sb-strip" data-no-pull>{games.map((g, i) => <GameCard key={g.id} g={g} i={i} compact />)}</ul>
      </>}
      {nw.loading ? <Loading rows={2} /> : top.length > 0 && <ul className="col" style={{ gap: 8, marginTop: 12 }}>{top.map((s, i) => <StoryCard key={s.id} s={s} i={i} />)}</ul>}
    </section>
  );
}

/* Bell alerts for every user: one morning scores update and the newest top stories (never a flood) */
const SCORES_KEY = 'tbr-hoops-scores-day', STORIES_KEY = 'tbr-hoops-seen-stories';
const readSet = () => { try { return new Set<string>(JSON.parse(localStorage.getItem(STORIES_KEY) ?? '[]')); } catch { return new Set<string>(); } };
export function useHoopsAlerts() {
  const sc = useQuery('hoops:scores', loadScores, { every: 5 * 60000 });
  const nw = useQuery('hoops:news', loadNews, { every: 15 * 60000 });
  const [, bump] = useState(0);
  const done = lastNight(sc.data);
  const day = done.length && sc.data ? (sc.data.today.games.some((g) => done.includes(g)) ? sc.data.today.day : sc.data.yesterday.day) : '';
  let seenDay = ''; try { seenDay = localStorage.getItem(SCORES_KEY) ?? ''; } catch { /* ignore */ }
  const seen = readSet(), dayAgo = new Date(Date.now() - 864e5).toISOString();
  // The two newest top stories from the last day that this person has not been alerted about yet
  const top = (nw.data ?? []).filter((s) => s.at > dayAgo).slice(0, 2);
  const fresh = top.filter((s) => !seen.has(s.id));
  const newScores = !!day && day > seenDay;
  const markSeen = () => {
    try {
      if (day) localStorage.setItem(SCORES_KEY, day);
      const all = [...top.map((s) => s.id), ...seen].slice(0, 200); localStorage.setItem(STORIES_KEY, JSON.stringify(all));
    } catch { /* ignore */ }
    bump((n) => n + 1);
  };
  return { count: (newScores ? 1 : 0) + fresh.length, scores: done, newScores, stories: top, freshIds: new Set(fresh.map((s) => s.id)), markSeen };
}
export function HoopsBell({ a, onGo }: { a: ReturnType<typeof useHoopsAlerts>; onGo: (to: string) => void }) {
  if (!a.scores.length && !a.stories.length) return null;
  const line = a.scores.slice(0, 3).map((g) => `${g.away.abbr} ${g.away.score}–${g.home.score} ${g.home.abbr}`).join(' · ');
  return (
    <>
      <div className="bell-head">Hoops today</div>
      <ul>
        {a.scores.length > 0 && <li><button className="list-row" style={{ width: '100%', textAlign: 'start', gap: 12 }} onClick={() => onGo('/hoops')}>
          <span className="bell-ball" aria-hidden="true"><Trophy size={18} /></span>
          <span className="grow" style={{ minWidth: 0 }}><strong>Last night in the NBA{a.newScores && <span className="new-dot" aria-label="new" />}</strong><span className="muted ellipsis" style={{ display: 'block', fontSize: '.82rem' }}>{a.scores.length} games · {line}</span></span>
        </button></li>}
        {a.stories.map((s) => <li key={s.id}><a className="list-row" style={{ gap: 12 }} href={s.url} target="_blank" rel="noopener noreferrer">
          <span className="bell-ball" aria-hidden="true"><Newspaper size={18} /></span>
          <span className="grow" style={{ minWidth: 0 }}><strong style={{ display: 'block' }}>{s.title}{a.freshIds.has(s.id) && <span className="new-dot" aria-label="new" />}</strong><span className="muted" style={{ fontSize: '.78rem' }}>{s.source} · {ago(s.at)}</span></span>
        </a></li>)}
      </ul>
    </>
  );
}
