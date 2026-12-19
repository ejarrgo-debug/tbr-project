import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BadgeCheck, ChevronRight, Heart, Info, Megaphone, Play, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PLAYERS, ME } from '../data/mock';
import { adMatches, authorOf, friendsAt, type Post, type Targeting } from '../data/social';
import { useApp } from '../lib/store';
import { Avatar } from './ui';

/* ---------- Friends stack: "Rayan, Zaid +1 train here" ---------- */
export function FriendStack({ ids, suffix = 'train here', max = 3, size = 28 }: { ids: string[]; suffix?: string; max?: number; size?: number }) {
  const ps = ids.map((i) => PLAYERS.find((p) => p.id === i)!).filter(Boolean);
  if (!ps.length) return null;
  const names = ps.slice(0, 2).map((p) => p.name.split(' ')[0]);
  const more = ps.length - names.length;
  return (
    <span className="row" style={{ gap: 8, minWidth: 0 }}>
      <span className="row" style={{ gap: 0, flex: 'none' }} aria-hidden="true">
        {ps.slice(0, max).map((p, i) => <span key={p.id} style={{ marginLeft: i ? -size * 0.3 : 0, borderRadius: '50%', boxShadow: '0 0 0 2px var(--pitch)' }}><Avatar name={p.name} size={size} /></span>)}
      </span>
      <span style={{ fontSize: '.8rem', color: 'var(--chrome-2)', minWidth: 0 }}><strong>{names.join(', ')}</strong>{more > 0 ? ` +${more}` : ''} {suffix}</span>
    </span>
  );
}

/* ---------- Post media: a looping motion clip (sample) or the uploaded video ---------- */
const seeded = (s: string, n: number) => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return Array.from({ length: n }, () => ((h = (h * 1103515245 + 12345) >>> 0) % 1000) / 1000); };

export function PostMedia({ post }: { post: Post }) {
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const bg = `radial-gradient(120% 90% at 80% 0%, hsla(${post.hue},85%,45%,.55), transparent 60%), linear-gradient(160deg, #15151b, #07070a)`;
  const poster = post.kind === 'announce' || post.kind === 'clinic';
  const r = seeded(post.id, 40);
  return (
    <div style={{ position: 'relative', aspectRatio: '4/5', maxHeight: 560, width: '100%', background: bg, overflow: 'hidden' }}>
      {post.videoUrl ? (
        <video src={post.videoUrl} controls playsInline muted loop autoPlay style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', background: '#000' }} />
      ) : (
        <>
          <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: poster ? 0.25 : 0.55 }} aria-hidden="true">
            <g stroke="rgba(233,233,238,.4)" strokeWidth="2" fill="none"><rect x="30" y="40" width="340" height="420" /><rect x="130" y="40" width="140" height="150" /><circle cx="200" cy="190" r="60" /><path d="M70 40 Q200 440 330 40" /><circle cx="200" cy="64" r="12" stroke="#ff3b4b" /></g>
          </svg>
          {post.kind === 'run' && !reduce && playing && r.slice(0, 10).map((v, i) => (
            <motion.span key={i} aria-hidden="true" style={{ position: 'absolute', width: 14, height: 14, borderRadius: '50%', background: i < 5 ? '#ff3b4b' : '#e9e9ee', boxShadow: '0 0 14px rgba(255,255,255,.3)' }}
              initial={{ left: `${15 + v * 70}%`, top: `${20 + r[i + 10] * 60}%` }}
              animate={{ left: [`${15 + v * 70}%`, `${15 + r[i + 20] * 70}%`, `${15 + r[i + 30] * 70}%`, `${15 + v * 70}%`], top: [`${20 + r[i + 10] * 60}%`, `${20 + r[(i + 5) % 40] * 60}%`, `${20 + r[(i + 15) % 40] * 60}%`, `${20 + r[i + 10] * 60}%`] }}
              transition={{ duration: 5 + v * 3, repeat: Infinity, ease: 'easeInOut' }} />
          ))}
          {post.kind === 'highlight' && !reduce && playing && (
            <>
              <motion.span aria-hidden="true" style={{ position: 'absolute', width: 18, height: 18, borderRadius: '50%', background: '#ff7a2f', boxShadow: '0 0 20px #ff7a2f' }}
                animate={{ left: ['30%', '42%', '50%', '50%', '50%'], top: ['78%', '30%', '13%', '20%', '78%'] }} transition={{ duration: 2.6, repeat: Infinity, times: [0, 0.35, 0.55, 0.7, 1], ease: 'easeOut' }} />
              <motion.span aria-hidden="true" style={{ position: 'absolute', left: '28%', width: 22, height: 22, borderRadius: '50%', background: '#ff3b4b' }} animate={{ top: ['80%', '78%', '80%'] }} transition={{ duration: 2.6, repeat: Infinity }} />
            </>
          )}
          {poster && (
            <div style={{ position: 'absolute', inset: 0, padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
              <motion.div aria-hidden="true" initial={{ x: '-120%' }} animate={{ x: '0%' }} transition={{ duration: 0.8 }} style={{ position: 'absolute', width: '170%', height: 54, left: '-25%', top: '34%', background: 'var(--blade)', rotate: '-17deg', opacity: 0.9 }} />
              <div className="mono" style={{ position: 'relative' }}>{post.kind === 'clinic' ? 'Coach group' : 'Academy'}</div>
              <div className="display chrome-text" style={{ position: 'relative', fontSize: 'clamp(2rem, 9vw, 3rem)', marginTop: 8 }}>{post.title}</div>
            </div>
          )}
        </>
      )}
      {!poster && !post.videoUrl && (
        <div style={{ position: 'absolute', left: 14, bottom: 14, right: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div className="display" style={{ fontSize: '1.5rem', textShadow: '0 2px 14px #000' }}>{post.title}</div>
          <button className="icon-btn" style={{ background: 'rgba(0,0,0,.5)' }} aria-label={playing ? 'Pause sample clip' : 'Play sample clip'} onClick={() => setPlaying((p) => !p)}><Play size={18} aria-hidden="true" /></button>
        </div>
      )}
      {post.length && !post.videoUrl && <span className="tag" style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,.6)' }}>{post.length}</span>}
      {!post.videoUrl && !post.mine && <span className="mono" style={{ position: 'absolute', top: 14, left: 14, fontSize: '.58rem', color: 'var(--chrome-2)', background: 'rgba(0,0,0,.5)', padding: '2px 6px' }}>Sample clip</span>}
    </div>
  );
}

export function targetLabel(t: Targeting) {
  return [t.emirate === 'All' ? 'All UAE' : t.emirate, t.maxAge < 25 ? `up to ${t.maxAge}` : 'any age', t.minRating ? `${t.minRating}+ rating` : 'any level'].join(' · ');
}

/* ---------- Post card ---------- */
export function PostCard({ post, contextFriends }: { post: Post; contextFriends?: string[] }) {
  const { liked, toggleLike, following, toggleFollow, friends, toast } = useApp();
  const nav = useNavigate();
  const a = authorOf(post.by);
  const on = liked.includes(post.id);
  const [why, setWhy] = useState(false);
  const fid = post.by.kind === 'academy' ? friendsAt(post.by.id, friends).map((p) => p.id) : contextFriends ?? [];
  const followId = post.by.kind === 'player' ? undefined : post.by.id;
  const youMatch = post.sponsored && adMatches(post.sponsored, { emirate: ME.emirate, age: ME.age, rating: 1586 });
  return (
    <motion.article className="card" style={{ padding: 0, overflow: 'hidden' }} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5 }}>
      <header className="row" style={{ padding: '12px 14px', gap: 10 }}>
        <Link to={a.to} className="row" style={{ gap: 10, flex: 1, minWidth: 0 }}>
          <Avatar name={a.name} size={40} ring={post.by.kind === 'academy' && post.by.id === ME.academyId} />
          <span style={{ minWidth: 0 }}>
            <span className="row" style={{ gap: 6 }}><strong className="ellipsis">{a.name}</strong>{post.by.kind !== 'player' && <BadgeCheck size={14} color="#39d98a" aria-label="Verified" />}</span>
            <span className="muted ellipsis" style={{ display: 'block', fontSize: '.76rem' }}>{a.sub} · {post.sponsored ? 'Sponsored' : post.ago}</span>
          </span>
        </Link>
        {post.sponsored && <button className="tag gold" onClick={() => setWhy((w) => !w)} aria-expanded={why}><Megaphone size={11} aria-hidden="true" />Sponsored<Info size={11} aria-hidden="true" /></button>}
        {followId && !post.sponsored && post.by.id !== ME.academyId && <button className={`chip${following.includes(followId) ? ' on' : ''}`} style={{ minHeight: 34 }} aria-pressed={following.includes(followId)} onClick={() => { toggleFollow(followId); toast(following.includes(followId) ? `Unfollowed ${a.name}` : `Following ${a.name}`); }}>{following.includes(followId) ? 'Following' : 'Follow'}</button>}
      </header>
      <AnimatePresence>
        {why && post.sponsored && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <p className="integration" style={{ margin: '0 14px 12px' }}><Info size={16} aria-hidden="true" /><span>You see this ad because {youMatch ? `you match its audience: ${targetLabel(post.sponsored)}.` : 'the advertiser targeted this audience: ' + targetLabel(post.sponsored) + '.'} Ads are always labelled. TBR never sells your data.</span></p>
          </motion.div>
        )}
      </AnimatePresence>
      <PostMedia post={post} />
      <div style={{ padding: '12px 14px 14px' }}>
        <div className="row" style={{ gap: 6 }}>
          <motion.button whileTap={{ scale: 0.8 }} className="icon-btn" aria-pressed={on} aria-label={on ? 'Unlike' : 'Like'} onClick={() => toggleLike(post.id)}>
            <motion.span animate={on ? { scale: [1, 1.4, 1] } : {}}><Heart size={22} fill={on ? '#ff3b4b' : 'none'} color={on ? '#ff3b4b' : 'currentColor'} aria-hidden="true" /></motion.span>
          </motion.button>
          <button className="icon-btn" aria-label="Share" onClick={async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: post.title, url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch { /* cancelled */ } }}><Share2 size={20} aria-hidden="true" /></button>
          <span className="tnum muted" style={{ fontSize: '.85rem' }}>{post.likes + (on ? 1 : 0)} likes</span>
          <span style={{ flex: 1 }} />
          {post.cta && <button className="btn btn-blade btn-sm" onClick={() => nav(post.cta!.to)}><span className="shine" />{post.cta.label}<ChevronRight size={15} aria-hidden="true" /></button>}
        </div>
        <p style={{ marginTop: 6, fontSize: '.92rem' }}><strong>{post.title}.</strong> <span className="muted">{post.caption}</span></p>
        {fid.length > 0 && <div style={{ marginTop: 10 }}><FriendStack ids={fid} suffix={post.by.kind === 'academy' ? 'train here' : 'going'} /></div>}
      </div>
    </motion.article>
  );
}
