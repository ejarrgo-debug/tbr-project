import { Printer, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Provisional, RatingRing, Sparkline } from '../components/ui';
import { SKILL_LABELS } from '../data/content';
import { getPlayerDetail } from '../lib/api';
import { useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

/** A plain progress report built only from confirmed games, coach evaluations and logged tests. */
export default function Reports() {
  const me = useMyPlayer();
  const toast = useApp((s) => s.toast);
  const q = useQuery(me ? `passport:${me.id}` : null, () => getPlayerDetail(me!.id));
  if (!me) return <div className="page"><PageHead kicker="Progress" title="Progress" accent="report." /><Empty title="No Passport yet" text="Create a Passport and play confirmed games to build a report." action={<Link className="btn btn-blade" to="/">Go home</Link>} /></div>;
  if (q.loading) return <div className="page"><Loading rows={3} /></div>;
  if (q.error && !q.data) return <div className="page"><ErrorNote msg={q.error} retry={q.reload} /></div>;
  const d = q.data!;
  const since = Date.now() - 30 * 86400000;
  const recent = d.games.filter((g) => g.status === 'confirmed' && new Date(g.at).getTime() >= since);
  const wins = recent.filter((g) => g.won).length;
  const delta = recent.filter((g) => g.mode === '1v1').reduce((a, g) => a + g.delta, 0);
  const latest = d.evaluations[0];
  return (
    <div className="page">
      <PageHead kicker="Progress report" title={d.player.name.split(' ')[0]} accent="this month." sub="Everything here comes from confirmed games, coach evaluations and logged tests. Nothing is estimated." right={<div className="row" style={{ gap: 8 }}><button className="btn btn-ghost btn-sm" onClick={() => window.print()}><Printer size={15} aria-hidden="true" />Print</button><button className="btn btn-ghost btn-sm" onClick={async () => { const url = `${location.origin}/passport/${d.player.id}`; try { if (navigator.share) await navigator.share({ title: `${d.player.name} · TBR`, url }); else { await navigator.clipboard.writeText(url); toast('Passport link copied'); } } catch { /* cancelled */ } }}><Share2 size={15} aria-hidden="true" />Share</button></div>} />
      <div className="grid md-g2" style={{ gap: 16, marginTop: 16 }}>
        <div className="card row" style={{ gap: 18, alignItems: 'center' }}>
          <RatingRing rating={d.player.rating1v1} size={130} />
          <div className="col" style={{ gap: 8, flex: 1 }}>
            <div className="row between"><span className="muted">30-day change</span><strong className={`tnum ${delta > 0 ? 'win-c' : delta < 0 ? 'blade-c' : ''}`}>{delta > 0 ? '+' : ''}{delta}</strong></div>
            <div className="row between"><span className="muted">Games</span><strong className="tnum">{recent.length}</strong></div>
            <div className="row between"><span className="muted">Wins</span><strong className="tnum">{wins}</strong></div>
            <Provisional games={d.player.games} />
          </div>
        </div>
        <div className="card"><div className="mono muted">Rating history</div>{d.history.length > 1 ? <div style={{ marginTop: 8 }}><Sparkline data={d.history} h={90} /></div> : <p className="muted" style={{ marginTop: 8 }}>The chart starts after the first confirmed 1v1.</p>}</div>
      </div>
      <section className="section"><h2 className="display h3" style={{ marginBottom: 10 }}>Latest coach feedback</h2>
        {latest ? <div className="card notch"><div className="row"><Avatar name={latest.coach} size={40} /><div><strong>{latest.coach}</strong><div className="mono muted">{latest.date}</div></div></div>{latest.summary && <p className="serif" style={{ fontSize: '1.2rem', margin: '12px 0' }}>“{latest.summary}”</p>}<div className="row wrap-row" style={{ gap: 6 }}>{Object.entries(latest.scores).map(([k, v]) => <span key={k} className="tag">{SKILL_LABELS[k as keyof typeof SKILL_LABELS]} {v}</span>)}{latest.focus.map((f) => <span key={f} className="tag blade">Focus · {f}</span>)}</div></div>
          : <Empty title="No coach feedback yet" text="Book a session and ask the coach to evaluate. It appears here and on the Passport." action={<Link className="btn btn-blade" to="/coaches">Find a coach</Link>} />}
      </section>
      {d.tests.length > 0 && <section className="section"><h2 className="display h3" style={{ marginBottom: 10 }}>Tests</h2><div className="card">{d.tests.map((t) => <div key={t.name} className="list-row"><div className="grow">{t.name}{t.selfReported && <span className="tag" style={{ marginInlineStart: 8 }}>Self-reported</span>}</div><strong className="tnum">{t.value}{t.unit}</strong><span className="mono muted">PB {t.best}{t.unit}</span></div>)}</div></section>}
    </div>
  );
}
