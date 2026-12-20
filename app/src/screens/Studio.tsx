import { LINK_HELP, parseVideoLink } from '../lib/videoLink';
import { Megaphone, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, Chips, Pick, Text } from '../components/forms';
import { PostCard, targetLabel } from '../components/social';
import { Empty, Loading, PageHead, Seg } from '../components/ui';
import { emirates } from '../data/content';
import type { Post, Targeting } from '../data/types';
import { audienceSize, createCampaign, createPost, endCampaign, friendly, listCampaigns, listPosts } from '../lib/api';
import { myActiveAcademy, useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

type Tab = 'post' | 'mine' | 'promote';
const KINDS = [{ v: 'highlight', l: 'Highlight' }, { v: 'run', l: 'Run' }, { v: 'clinic', l: 'Clinic' }, { v: 'announce', l: 'Announcement' }];

export default function Studio() {
  const { userId, role, coach } = useMe();
  const academy = useMe(myActiveAcademy);
  const me = useMyPlayer();
  const toast = useApp((s) => s.toast);
  const [tab, setTab] = useState<Tab>('post');
  const author: 'academy' | 'coach' | 'player' | undefined = role === 'academy' && academy ? 'academy' : role === 'coach' && coach ? 'coach' : me ? 'player' : undefined;
  const pq = useQuery(`posts:mine:${userId}`, async () => (await listPosts(userId, { limit: 100 })).filter((p) => p.mine));
  const cq = useQuery('campaigns', listCampaigns);
  const [promoting, setPromoting] = useState<Post | null>(null);

  if (!author) return <div className="page"><PageHead kicker="Studio" title="Post and" accent="promote." /><Empty title="Set up a profile first" text="Posts come from a player, a coach or an academy. Finish setting up your profile and you can post." action={<Link className="btn btn-blade" to="/">Go home</Link>} /></div>;
  const as = author === 'academy' ? academy!.name : author === 'coach' ? coach!.name : me!.name;
  return (
    <div className="page">
      <PageHead kicker="Studio" title="Post and" accent="promote." sub={`Posting as ${as}. Promotions are free while TBR is launching, and you only see how many people saw it, never who.`} />
      <div className="section" style={{ overflowX: 'auto' }}><Seg value={tab} onChange={(t) => { setTab(t); if (t !== 'promote') setPromoting(null); }} label="Studio" options={[{ v: 'post', l: 'New post' }, { v: 'mine', l: `My posts${pq.data?.length ? ` · ${pq.data.length}` : ''}` }, { v: 'promote', l: 'Promotions' }]} /></div>
      {tab === 'post' && <Compose author={author} onPosted={() => { toast('Posted to the Scene'); setTab('mine'); }} />}
      {tab === 'mine' && (pq.loading ? <Loading /> : (pq.data ?? []).length ? <div className="grid md-g2" style={{ gap: 16, maxWidth: 900 }}>{(pq.data ?? []).map((p) => <div key={p.id}><PostCard post={p} /><button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => { setPromoting(p); setTab('promote'); }}><Megaphone size={15} aria-hidden="true" />Promote this post</button></div>)}</div> : <Empty title="No posts yet" text="Your posts show up here." action={<button className="btn btn-blade" onClick={() => setTab('post')}>Make your first post</button>} />)}
      {tab === 'promote' && (
        <div className="grid md-g2" style={{ gap: 16, alignItems: 'start' }}>
          <Promote posts={pq.data ?? []} initial={promoting} onDone={() => toast('Promotion is live')} uid={userId!} />
          <div className="card"><h2 className="display h3" style={{ marginBottom: 10 }}>Your promotions</h2>
            {cq.loading ? <Loading rows={1} /> : (cq.data ?? []).length ? (cq.data ?? []).map((c) => <div key={c.id} className="list-row"><div className="grow"><strong className="ellipsis" style={{ display: 'block' }}>{c.postTitle}</strong><span className="muted" style={{ fontSize: '.78rem' }}>{targetLabel(c.audience)} · {c.days} days</span></div><div style={{ textAlign: 'right' }}><div className="display tnum">{c.reach}</div><div className="mono muted" style={{ fontSize: '.58rem' }}>PEOPLE REACHED</div></div>{c.status === 'live' ? <button className="icon-btn" aria-label="End promotion" onClick={async () => { await endCampaign(c.id); toast('Promotion ended'); }}><Trash2 size={16} aria-hidden="true" /></button> : <span className="tag">{c.status}</span>}</div>) : <p className="muted">No promotions yet. Pick a post and choose who should see it.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function Compose({ author, onPosted }: { author: 'academy' | 'coach' | 'player'; onPosted: () => void }) {
  const { userId, coach } = useMe();
  const academy = useMe(myActiveAcademy);
  const me = useMyPlayer();
  const [kind, setKind] = useState('highlight'); const [title, setTitle] = useState(''); const [cap, setCap] = useState(''); const [file, setFile] = useState<File | null>(null); const [link, setLink] = useState(''); const [mode, setMode] = useState<'link' | 'upload'>('link');
  const [cta, setCta] = useState('none'); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const preview = useRef<string | undefined>(undefined); const [, force] = useState(0);
  useEffect(() => () => { if (preview.current) URL.revokeObjectURL(preview.current); }, []);
  const ctas: Record<string, { label: string; to: string } | undefined> = {
    none: undefined,
    trial: author === 'academy' ? { label: 'Request a trial', to: `/academies/${academy?.id}` } : undefined,
    book: author === 'coach' ? { label: 'Book a session', to: `/coaches/${coach?.id}` } : undefined,
    groups: { label: 'See groups', to: '/groups' },
    runs: { label: 'Find the run', to: '/runs' },
    me: author === 'player' ? { label: 'View Passport', to: `/passport/${me?.id}` } : undefined,
  };
  const options = Object.entries(ctas).filter(([k, v]) => k === 'none' || v).map(([k]) => k);
  const labels: Record<string, string> = { none: 'No button', trial: 'Request a trial', book: 'Book a session', groups: 'See groups', runs: 'Find the run', me: 'View Passport' };
  return (
    <form className="card col" style={{ gap: 14, maxWidth: 560 }} noValidate onSubmit={async (e) => {
      e.preventDefault(); setErr('');
      if (!title.trim()) return setErr('Give the post a title.');
      if (mode === 'upload' && file && !/^video\//.test(file.type)) return setErr('Pick a video file (mp4, mov or webm).');
      if (mode === 'link' && link.trim() && !parseVideoLink(link)) return setErr(`That link isn't supported. Paste a ${LINK_HELP} video link.`);
      setBusy(true);
      try { await createPost({ uid: userId!, authorKind: author, academyId: author === 'academy' ? academy?.id : undefined, coachId: author === 'coach' ? coach?.id : undefined, playerId: author === 'player' ? me?.id : undefined, kind, title, caption: cap, file: mode === 'upload' ? file ?? undefined : undefined, link: mode === 'link' ? link : undefined, cta: ctas[cta] }); setTitle(''); setCap(''); setFile(null); setLink(''); onPosted(); }
      catch (x) { setErr(friendly((x as Error).message)); } setBusy(false);
    }}>
      <Chips label="What is it?" options={KINDS.map((k) => k.l)} value={[KINDS.find((k) => k.v === kind)!.l]} set={(v) => v.length && setKind(KINDS.find((k) => k.l === v[v.length - 1])!.v)} />
      <Text id="st-t" label="Title" value={title} set={setTitle} maxLength={60} placeholder="Friday night run" required />
      <Area id="st-c" label="Caption" value={cap} set={setCap} maxLength={200} />
      <div className="field">
        <div className="row" style={{ gap: 8, marginBottom: 8 }} role="tablist" aria-label="Video source">
          {(['link', 'upload'] as const).map((m) => <button key={m} type="button" role="tab" aria-selected={mode === m} className={`chip${mode === m ? ' on' : ''}`} onClick={() => setMode(m)}>{m === 'link' ? 'Paste a link (free)' : 'Upload a short clip'}</button>)}
        </div>
        {mode === 'link' ? (<>
          <label htmlFor="st-l">Video link (optional)</label>
          <input id="st-l" className="input" inputMode="url" autoComplete="off" placeholder="https://youtube.com/…  or  instagram.com/…" value={link} onChange={(e) => setLink(e.target.value)} />
          <p className="muted" style={{ fontSize: '.78rem', marginTop: 6 }}>{LINK_HELP}. They host it, so your video plays smoothly. YouTube and Vimeo play inside TBR; Instagram and TikTok open with one tap.</p>
        </>) : (<>
          <label htmlFor="st-v">Short clip (optional, up to 25 MB, about 30 seconds)</label>
          <label className="btn btn-ghost btn-block" style={{ cursor: 'pointer' }}><Upload size={16} aria-hidden="true" />{file ? file.name : 'Choose a video'}<input id="st-v" type="file" accept="video/mp4,video/quicktime,video/webm" className="sr-only" onChange={(e) => { const f = e.target.files?.[0] ?? null; if (preview.current) URL.revokeObjectURL(preview.current); preview.current = f ? URL.createObjectURL(f) : undefined; setFile(f); force((n) => n + 1); }} /></label>
          {preview.current && <video src={preview.current} controls playsInline style={{ width: '100%', maxHeight: 320, background: '#000', marginTop: 8 }} aria-label="Video preview" />}
        </>)}
      </div>
      <Pick id="st-b" label="Button on the post" value={cta} set={setCta} options={options} hint={labels[cta]} />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-blade btn-block" disabled={busy} type="submit"><span className="shine" />{busy ? (file ? 'Uploading…' : 'Posting…') : 'Post to the Scene'}</button>
    </form>
  );
}

function Promote({ posts, initial, uid, onDone }: { posts: Post[]; initial: Post | null; uid: string; onDone: () => void }) {
  const [postId, setPostId] = useState(initial?.id ?? posts[0]?.id ?? '');
  const [t, setT] = useState<Targeting>({ emirate: 'All', maxAge: 60, minRating: 0 }); const [budget, setBudget] = useState('0'); const [days, setDays] = useState('7'); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const size = useQuery(`aud:${t.emirate}:${t.maxAge}:${t.minRating}`, () => audienceSize(t));
  if (!posts.length) return <Empty title="Post something first" text="You promote one of your own posts." />;
  return (
    <form className="card col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); setErr(''); if (!postId) return setErr('Pick a post.'); const d = Number(days); if (!d || d < 1 || d > 30) return setErr('Run it for 1–30 days.'); setBusy(true); try { await createCampaign({ uid, postId, audience: t, budgetPerDay: Number(budget) || 0, days: d }); onDone(); } catch (x) { setErr(friendly((x as Error).message)); } setBusy(false); }}>
      <h2 className="display h3">Promote a post</h2>
      <div className="field"><label htmlFor="pr-p">Post</label><select id="pr-p" className="input" value={postId} onChange={(e) => setPostId(e.target.value)}>{posts.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
      <Pick id="pr-e" label="Emirate" value={t.emirate} set={(v) => setT({ ...t, emirate: v as Targeting['emirate'] })} options={['All', ...emirates]} />
      <Pick id="pr-a" label="Players up to age" value={String(t.maxAge)} set={(v) => setT({ ...t, maxAge: Number(v) })} options={['12', '14', '16', '18', '25', '60']} />
      <Pick id="pr-r" label="Minimum rating" value={String(t.minRating)} set={(v) => setT({ ...t, minRating: Number(v) })} options={['0', '1200', '1400', '1600']} hint="0 means any level." />
      <div className="grid g2" style={{ gap: 12 }}><Text id="pr-d" label="Days" value={days} set={setDays} inputMode="numeric" /><Text id="pr-b" label="Budget per day (AED)" value={budget} set={setBudget} inputMode="numeric" hint="Free during launch." /></div>
      <p className="muted" style={{ fontSize: '.88rem' }}>About <strong style={{ color: '#fff' }}>{size.data ?? '…'}</strong> player{size.data === 1 ? ' matches' : 's match'}: {targetLabel(t)}.</p>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-blade btn-block" disabled={busy} type="submit"><Megaphone size={16} aria-hidden="true" />Start promotion</button>
    </form>
  );
}
