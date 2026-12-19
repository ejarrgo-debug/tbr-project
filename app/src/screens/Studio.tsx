import { AnimatePresence, motion } from 'motion/react';
import { Film, Megaphone, Rocket, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ME, academy, coach, emirates } from '../data/mock';
import { academyIdentity, coachIdentity, estimateReach, type Author, type Post, type Targeting } from '../data/social';
import { checkout } from '../lib/integrations';
import { useApp } from '../lib/store';
import { DemoFlag, Integration, PageHead, Seg } from '../components/ui';
import { PostCard, targetLabel } from '../components/social';

type Tab = 'create' | 'boost' | 'results';

export default function Studio() {
  const { role, posts, addPost, boostPost, campaigns, trials, groups, toast } = useApp();
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('create');
  const author: Author = role === 'academy' ? { kind: 'academy', id: academyIdentity } : role === 'coach' ? { kind: 'coach', id: coachIdentity } : { kind: 'player', id: 'p0' };
  const who = author.kind === 'academy' ? academy(author.id)!.name : author.kind === 'coach' ? coach(author.id)!.name : ME.name;
  const canAd = author.kind !== 'player';

  /* create */
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string>();
  const [fileName, setFileName] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [kind, setKind] = useState<Post['kind']>('run');
  const myGroups = groups.filter((g) => g.coachId === coachIdentity || g.mine);
  const [cta, setCta] = useState(author.kind === 'academy' ? 'trial' : author.kind === 'coach' ? 'group' : 'passport');
  function mkCta(): Post['cta'] {
    if (cta === 'trial' && author.kind === 'academy') return { label: 'Book free trial', to: `/academies/${author.id}` };
    if (cta === 'group') return { label: 'Join group', to: `/groups?g=${myGroups[0]?.id ?? 'g1'}` };
    if (cta === 'passport') return { label: 'View Passport', to: '/passport/p0' };
    return undefined;
  }
  const preview: Post = { id: 'preview', by: author, kind, title: title || 'Your title', caption: caption || 'Say what this is and who it’s for.', hue: 350, length: '', likes: 0, ago: 'now', cta: mkCta(), videoUrl: url, mine: true, sample: true };

  /* boost */
  const mineBoostable = useMemo(() => posts.filter((p) => p.mine && p.by.id === author.id && !p.sponsored), [posts, author.id]);
  const [pid, setPid] = useState('');
  const [aud, setAud] = useState<Targeting>({ emirate: 'Dubai', maxAge: 18, minRating: 0 });
  const [budget, setBudget] = useState(30);
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const est = estimateReach(aud, budget, days);
  const selected = pid || mineBoostable[0]?.id || '';

  async function launch() {
    setBusy(true);
    const r = await checkout({ amountAed: budget * days, description: 'TBR promoted post', payee: 'TBR Ads', kind: 'run' });
    boostPost({ postId: selected, by: author, audience: aud, budgetPerDay: budget, days, est: { reach: est.reach } });
    setBusy(false); setTab('results'); toast(`Campaign live. Demo ref ${r.reference}`);
  }

  const myCampaigns = campaigns.filter((c) => c.by.id === author.id);
  const myTrials = trials.filter((t) => t.academyId === academyIdentity);

  return (
    <div className="page">
      <PageHead kicker={`Studio · ${who}`} title="Show your game." accent="Grow your crowd." sub={author.kind === 'academy' ? 'Post your runs, then promote them to players who match. Every trial request lands in your dashboard.' : author.kind === 'coach' ? 'Post a clip or a clinic, then promote it to hoopers near your court. Bookings land in Hoop groups.' : 'Post a highlight. Friends see it in the Scene and on your Passport.'} right={<DemoFlag />} />
      <div style={{ overflowX: 'auto' }}><Seg value={tab} onChange={setTab} label="Studio" options={[{ v: 'create', l: 'Create post' }, ...(canAd ? [{ v: 'boost' as Tab, l: 'Promote' }, { v: 'results' as Tab, l: 'Results' }] : [])]} /></div>

      {tab === 'create' && (
        <div className="grid md-g2 section" style={{ gap: 20, alignItems: 'start' }}>
          <div className="card">
            <input ref={fileRef} type="file" accept="video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (url) URL.revokeObjectURL(url); setUrl(URL.createObjectURL(f)); setFileName(f.name); } }} />
            <button className="card hover" style={{ width: '100%', textAlign: 'center', borderStyle: 'dashed', padding: 24 }} onClick={() => fileRef.current?.click()}>
              <Upload size={26} className="blade-c" aria-hidden="true" /><div style={{ fontWeight: 700, marginTop: 8 }}>{fileName || 'Choose a video'}</div><div className="muted" style={{ fontSize: '.8rem' }}>A run, a highlight or a clinic · up to 60s</div>
            </button>
            <div className="field" style={{ marginTop: 14 }}><label htmlFor="pt">Title</label><input id="pt" className="input" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="field"><label htmlFor="pc">Caption</label><textarea id="pc" className="input" rows={3} value={caption} maxLength={200} onChange={(e) => setCaption(e.target.value)} /></div>
            <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Type</span><div className="chips">{(['run', 'highlight', 'clinic', 'announce'] as const).map((k) => <button key={k} className={`chip${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{k === 'announce' ? 'announcement' : k}</button>)}</div></div>
            <div className="field"><span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>Button on the post</span>
              <div className="chips">{(author.kind === 'academy' ? [['trial', 'Book free trial']] : author.kind === 'coach' ? [['group', 'Join group']] : [['passport', 'View Passport']]).concat([['none', 'None']]).map(([v, l]) => <button key={v} className={`chip${cta === v ? ' on' : ''}`} aria-pressed={cta === v} onClick={() => setCta(v)}>{l}</button>)}</div></div>
            <button className="btn btn-blade" style={{ width: '100%' }} disabled={!title.trim()} onClick={() => { addPost({ by: author, kind, title: title.trim(), caption: caption.trim(), hue: 350, length: '', cta: mkCta(), videoUrl: url }); toast('Posted to the Scene'); nav('/scene'); }}><span className="shine" />Post to the Scene</button>
            <div style={{ marginTop: 12 }}><Integration>Preview: your video stays on this device. Live version uploads to Supabase Storage with automatic compression, and moderation before it reaches the Scene.</Integration></div>
          </div>
          <div><div className="mono muted" style={{ marginBottom: 8 }}>Live preview</div><PostCard post={preview} /></div>
        </div>
      )}

      {tab === 'boost' && (
        <div className="grid md-g2 section" style={{ gap: 20, alignItems: 'start' }}>
          <div className="card">
            {mineBoostable.length === 0 ? (<div style={{ textAlign: 'center', padding: 20 }}><Film size={26} className="muted" aria-hidden="true" /><p style={{ margin: '10px 0' }}>Post a video first, then promote it.</p><button className="btn btn-blade" onClick={() => setTab('create')}><span className="shine" />Create a post</button></div>) : (<>
              <div className="field"><label htmlFor="bp">Post to promote</label><select id="bp" className="input" value={selected} onChange={(e) => setPid(e.target.value)}>{mineBoostable.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
              <div className="field"><label htmlFor="be">Who sees it · emirate</label><select id="be" className="input" value={aud.emirate} onChange={(e) => setAud({ ...aud, emirate: e.target.value as Targeting['emirate'] })}><option>All</option>{emirates.map((e) => <option key={e}>{e}</option>)}</select></div>
              <div className="field"><label htmlFor="ba">Players up to age: <strong>{aud.maxAge}</strong></label><input id="ba" type="range" min={8} max={25} value={aud.maxAge} onChange={(e) => setAud({ ...aud, maxAge: +e.target.value })} style={{ width: '100%', accentColor: '#e3182c' }} /></div>
              <div className="field"><label htmlFor="br">Minimum rating</label><select id="br" className="input" value={aud.minRating} onChange={(e) => setAud({ ...aud, minRating: +e.target.value })}>{[0, 1200, 1400, 1600].map((r) => <option key={r} value={r}>{r ? `${r}+` : 'Any level'}</option>)}</select></div>
              <div className="grid g2" style={{ gap: 10 }}>
                <div className="field"><label htmlFor="bb">AED per day</label><input id="bb" className="input" type="number" min={10} max={500} value={budget} onChange={(e) => setBudget(Math.max(10, +e.target.value))} /></div>
                <div className="field"><label htmlFor="bd">Days</label><input id="bd" className="input" type="number" min={1} max={30} value={days} onChange={(e) => setDays(Math.min(30, Math.max(1, +e.target.value)))} /></div>
              </div>
            </>)}
          </div>
          <div className="card" style={{ background: 'radial-gradient(100% 120% at 100% 0%, rgba(227,24,44,.2), var(--pitch) 60%)' }}>
            <div className="mono blade-c"><Megaphone size={13} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> Estimate</div>
            <div className="display chrome-text" style={{ fontSize: '2.6rem', marginTop: 8 }}>~{est.reach.toLocaleString()}</div>
            <div className="muted">players reached · {targetLabel(aud)}</div>
            <div className="row between" style={{ margin: '14px 0', fontSize: '.9rem' }}><span>Total spend</span><strong>AED {budget * days}</strong></div>
            {est.capped && <p className="muted" style={{ fontSize: '.8rem' }}>Your budget is more than this audience needs. Reach is capped at everyone who matches, seen about 3 times.</p>}
            {est.audience < 40 && <p className="muted" style={{ fontSize: '.8rem' }}>Small audience. Widen the age or emirate to reach more players.</p>}
            <p className="muted" style={{ fontSize: '.78rem', margin: '10px 0' }}>Players see “Sponsored” and a “why am I seeing this” note. You pay for reach only. No player data is shared with you.</p>
            <button className="btn btn-blade" style={{ width: '100%' }} disabled={busy || !selected} onClick={launch}><span className="shine" /><Rocket size={16} aria-hidden="true" />{busy ? 'Starting…' : `Start campaign · AED ${budget * days}`}</button>
            <p className="muted" style={{ fontSize: '.72rem', marginTop: 8 }}>Demo: no payment is taken. Estimates use a CPM of AED 15; live numbers will come from the ad server.</p>
          </div>
        </div>
      )}

      {tab === 'results' && (
        <section className="section">
          <div className="grid g3" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 12 }}>
            {[['Campaigns', myCampaigns.length], ['Est. reach', myCampaigns.reduce((s, c) => s + c.est.reach, 0).toLocaleString()], ['Trial requests', author.kind === 'academy' ? myTrials.length : '—']].map(([k, v]) => <div key={k as string} className="stat card"><div className="v chrome-text">{v}</div><div className="mono muted k">{k}</div></div>)}
          </div>
          <div className="card" style={{ marginTop: 14 }}>
            <AnimatePresence>{myCampaigns.length === 0 ? <p className="muted" key="e">No campaigns yet. Promote a post to start.</p> : myCampaigns.map((c) => { const p = posts.find((x) => x.id === c.postId); return (
              <motion.div key={c.id} className="list-row" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><div className="grow"><strong>{p?.title}</strong><div className="muted" style={{ fontSize: '.8rem' }}>{targetLabel(c.audience)} · AED {c.budgetPerDay}/day × {c.days}</div></div><span className="tag gold">Estimated ~{c.est.reach.toLocaleString()}</span></motion.div>); })}</AnimatePresence>
          </div>
          {author.kind === 'academy' && <p style={{ marginTop: 14 }}><Link to="/academy" className="blade-c">See trial requests in your academy dashboard →</Link></p>}
        </section>
      )}
    </div>
  );
}
