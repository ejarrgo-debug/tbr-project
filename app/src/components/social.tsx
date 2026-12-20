import { parseVideoLink } from '../lib/videoLink';
import { MoreMenu } from './Safety';
import { AnimatePresence, motion } from 'motion/react';
import { BadgeCheck, ChevronRight, Heart, Info, Megaphone, Share2, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Player, Post, Targeting } from '../data/types';
import { deletePost, listFollows, listFriendships, logImpression, setFollow, setLike } from '../lib/api';
import { useMe } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import { Avatar } from './ui';

/** Accepted friends of any of my players. */
export function useFriends(): Player[] {
  const players = useMe((s) => s.players);
  const ids = players.map((p) => p.id);
  const q = useQuery(ids.length ? `friends:${ids.join()}` : null, () => listFriendships(ids));
  return (q.data ?? []).filter((f) => f.status === 'accepted').map((f) => f.other);
}
export const friendsAt = (friends: Player[], academyId: string) => friends.filter((p) => p.academyId === academyId && p.academyConfirmed);

/* ---------- Friends stack: "Rayan, Zaid +1 train here" ---------- */
export function FriendStack({ people, suffix = 'train here', max = 3, size = 28 }: { people: Player[]; suffix?: string; max?: number; size?: number }) {
  if (!people.length) return null;
  const names = people.slice(0, 2).map((p) => p.name.split(' ')[0]);
  const more = people.length - names.length;
  return (
    <span className="row" style={{ gap: 8, minWidth: 0 }}>
      <span className="row" style={{ gap: 0, flex: 'none' }} aria-hidden="true">
        {people.slice(0, max).map((p, i) => <span key={p.id} style={{ marginInlineStart: i ? -size * 0.3 : 0, borderRadius: '50%', boxShadow: '0 0 0 2px var(--pitch)' }}><Avatar src={p.photo} name={p.name} size={size} /></span>)}
      </span>
      <span style={{ fontSize: '.8rem', color: 'var(--chrome-2)', minWidth: 0 }}><strong>{names.join(', ')}</strong>{more > 0 ? ` +${more}` : ''} {suffix}</span>
    </span>
  );
}

const hueOf = (s: string) => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h % 360; };

/** The uploaded video, or a title poster when the post has no video. */
export function PostMedia({ post }: { post: Post }) {
  const hue = hueOf(post.by.id || post.id);
  const emb = post.linkUrl ? parseVideoLink(post.linkUrl) : null;
  const label = post.kind === 'clinic' ? 'Coach group' : post.kind === 'run' ? 'Run' : post.kind === 'announce' ? (post.by.kind === 'academy' ? 'Academy' : 'Announcement') : 'Highlight';
  return (
    <div style={{ position: 'relative', aspectRatio: post.videoUrl ? '4/5' : emb?.kind === 'iframe' ? (emb.vertical ? '9/14' : '16/9') : '16/10', maxHeight: 560, width: '100%', background: `radial-gradient(120% 90% at 80% 0%, hsla(${hue},85%,45%,.55), transparent 60%), linear-gradient(160deg, #15151b, #07070a)`, overflow: 'hidden' }}>
      {emb?.kind === 'iframe' ? (
        <iframe src={emb.src} title={post.title} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#000' }} />
      ) : post.videoUrl ? (
        <video src={post.videoUrl} controls playsInline preload="metadata" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', background: '#000' }} aria-label={post.title} />
      ) : (
        <div style={{ position: 'absolute', inset: 0, padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <motion.div aria-hidden="true" initial={{ x: '-120%' }} whileInView={{ x: '0%' }} viewport={{ once: true }} transition={{ duration: 0.8 }} style={{ position: 'absolute', width: '170%', height: 54, left: '-25%', top: '34%', background: 'var(--blade)', rotate: '-17deg', opacity: 0.85 }} />
          <div className="mono" style={{ position: 'relative' }}>{label}</div>
          <div className="display chrome-text" style={{ position: 'relative', fontSize: 'clamp(1.8rem, 8vw, 2.6rem)', marginTop: 8 }}>{post.title}</div>
          {emb?.kind === 'card' && <a className="btn btn-blade btn-sm" style={{ position: 'relative', marginTop: 14, alignSelf: 'flex-start' }} href={emb.url} target="_blank" rel="noopener noreferrer">Watch on {emb.site}</a>}
        </div>
      )}
    </div>
  );
}

export const targetLabel = (t: Targeting) => [t.emirate === 'All' ? 'All UAE' : t.emirate, t.maxAge < 60 ? `up to ${t.maxAge}` : 'any age', t.minRating ? `${t.minRating}+ rating` : 'any level'].join(' · ');

/* ---------- Post card ---------- */
export function PostCard({ post, friends = [] }: { post: Post; friends?: Player[] }) {
  const { userId, academies, coach } = useMe();
  const toast = useApp((s) => s.toast);
  const nav = useNavigate();
  const [why, setWhy] = useState(false);
  const follows = useQuery(userId ? 'follows' : null, listFollows);
  const on = post.liked;
  const sponsored = !!post.campaignId;
  const ref = useRef<HTMLElement>(null);
  const seen = useRef(false);
  useEffect(() => {
    if (!sponsored || !ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen.current) { seen.current = true; logImpression(post.campaignId!); } }, { threshold: 0.6 });
    io.observe(ref.current); return () => io.disconnect();
  }, [sponsored, post.campaignId]);
  const following = (follows.data ?? []).some((f) => f.kind === post.by.kind && f.id === post.by.id);
  const myPlayers = useMe((s) => s.players);
  const own = post.mine || academies.some((a) => a.id === post.by.id) || coach?.id === post.by.id || myPlayers.some((p) => p.id === post.by.id);
  const fr = post.by.kind === 'academy' ? friendsAt(friends, post.by.id) : [];
  const guard = async (fn: () => Promise<unknown>) => { try { await fn(); } catch (e) { toast((e as Error).message); } };
  return (
    <motion.article ref={ref} className="card" style={{ padding: 0, overflow: 'hidden' }} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5 }}>
      <header className="row" style={{ padding: '12px 14px', gap: 10 }}>
        <Link to={post.by.to} className="row" style={{ gap: 10, flex: 1, minWidth: 0 }}>
          <Avatar src={post.by.photo} name={post.by.name} size={40} ring={post.by.kind === 'academy'} />
          <span style={{ minWidth: 0 }}>
            <span className="row" style={{ gap: 6 }}><strong className="ellipsis">{post.by.name}</strong>{post.by.verified && <BadgeCheck size={14} color="#39d98a" aria-label="Verified" />}</span>
            <span className="muted ellipsis" style={{ display: 'block', fontSize: '.76rem' }}>{post.by.sub} · {sponsored ? 'Sponsored' : post.ago}</span>
          </span>
        </Link>
        {sponsored && <button className="tag gold" style={{ minHeight: 32 }} onClick={() => setWhy((w) => !w)} aria-expanded={why}><Megaphone size={11} aria-hidden="true" />Sponsored<Info size={11} aria-hidden="true" /></button>}
        {!own && !sponsored && userId && <button className={`chip${following ? ' on' : ''}`} style={{ minHeight: 34 }} aria-pressed={following} onClick={() => guard(async () => { await setFollow(userId, { kind: post.by.kind, id: post.by.id }, !following); toast(following ? 'Unfollowed' : `Following ${post.by.name}`); })}>{following ? 'Following' : 'Follow'}</button>}
        {!post.mine && !sponsored && <MoreMenu target={{ kind: 'post', id: post.id, label: `Post by ${post.by.name}: ${post.title}` }} ownerProfileId={post.authorId} ownerName={post.by.name} />}
        {post.mine && !sponsored && <button className="icon-btn" aria-label="Delete post" onClick={() => guard(async () => { await deletePost(post.id, post.videoUrl); toast('Post deleted'); })}><Trash2 size={17} aria-hidden="true" /></button>}
      </header>
      <AnimatePresence>
        {why && sponsored && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <p className="integration" style={{ margin: '0 14px 12px' }}><Info size={16} aria-hidden="true" /><span>You see this because you match the advertiser's audience (emirate, age and level). Advertisers never see who you are, only how many people saw it.</span></p>
          </motion.div>
        )}
      </AnimatePresence>
      <PostMedia post={post} />
      <div style={{ padding: '12px 14px 14px' }}>
        <div className="row" style={{ gap: 6 }}>
          <motion.button whileTap={{ scale: 0.8 }} className="icon-btn" aria-pressed={on} aria-label={on ? 'Unlike' : 'Like'} disabled={!userId} onClick={() => guard(() => setLike(userId!, post.id, !on))}>
            <motion.span animate={on ? { scale: [1, 1.4, 1] } : {}}><Heart size={22} fill={on ? '#ff3b4b' : 'none'} color={on ? '#ff3b4b' : 'currentColor'} aria-hidden="true" /></motion.span>
          </motion.button>
          <button className="icon-btn" aria-label="Share" onClick={async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: post.title, url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch { /* cancelled */ } }}><Share2 size={20} aria-hidden="true" /></button>
          <span className="tnum muted" style={{ fontSize: '.85rem', whiteSpace: 'nowrap' }}>{post.likes} {post.likes === 1 ? 'like' : 'likes'}</span>
          <span style={{ flex: 1 }} />
          {post.cta && <button className="btn btn-blade btn-sm" onClick={() => nav(post.cta!.to)}><span className="shine" />{post.cta.label}<ChevronRight size={15} aria-hidden="true" /></button>}
        </div>
        <p style={{ marginTop: 6, fontSize: '.92rem' }}><strong>{post.title}.</strong> <span className="muted">{post.caption}</span></p>
        {fr.length > 0 && <div style={{ marginTop: 10 }}><FriendStack people={fr} /></div>}
      </div>
    </motion.article>
  );
}
