import { OfficialStrip } from '../components/Official';
import { motion } from 'motion/react';
import { Clapperboard, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Seg } from '../components/ui';
import { PostCard, friendsAt, useFriends } from '../components/social';
import type { Post } from '../data/types';
import { listAds, listFollows, listPosts } from '../lib/api';
import { useMe } from '../lib/me';
import { useQuery } from '../lib/query';

type Tab = 'foryou' | 'following' | 'friends' | 'academies' | 'coaches';

export default function Scene() {
  const { role, userId, players } = useMe();
  const [tab, setTab] = useState<Tab>('foryou');
  const friends = useFriends();
  const pq = useQuery(`posts:${userId}`, () => listPosts(userId));
  const aq = useQuery(`ads:${userId}:${players.map((p) => p.id).join()}`, () => listAds(userId));
  const fq = useQuery(userId ? 'follows' : null, listFollows);
  const follows = fq.data ?? [];
  const posts = pq.data ?? [];

  const feed = useMemo(() => {
    const isFriendPost = (p: Post) => friends.some((f) => f.id === p.by.id && p.by.kind === 'player') || (p.by.kind === 'academy' && friendsAt(friends, p.by.id).length > 0);
    const isFollowed = (p: Post) => follows.some((f) => f.kind === p.by.kind && f.id === p.by.id);
    const ownAcademyIds = players.map((p) => p.academyId).filter(Boolean);
    if (tab === 'following') return posts.filter((p) => isFollowed(p) || isFriendPost(p));
    if (tab === 'friends') return posts.filter(isFriendPost);
    if (tab === 'academies') return posts.filter((p) => p.by.kind === 'academy');
    if (tab === 'coaches') return posts.filter((p) => p.by.kind === 'coach');
    const score = (p: Post) => Number(isFriendPost(p) || ownAcademyIds.includes(p.by.id)) * 2 + Number(isFollowed(p));
    const list = [...posts].sort((a, b) => score(b) - score(a));
    const ads = aq.data ?? []; const out: Post[] = [];
    list.forEach((p, i) => { out.push(p); if ((i + 1) % 4 === 0 && ads[Math.floor(i / 4)]) out.push(ads[Math.floor(i / 4)]); });
    if (!list.length && ads.length) out.push(...ads.slice(0, 1));
    return out;
  }, [posts, aq.data, tab, follows, friends, players]);

  return (
    <div className="page">
      <PageHead kicker="The Scene" title="Where the game" accent="lives." sub="Academy runs, coach clinics and your friends’ highlights. Everything here leads somewhere: a trial, a group, a Passport."
        right={<Link to="/studio" className="btn btn-blade btn-sm"><span className="shine" /><Clapperboard size={15} aria-hidden="true" />{role === 'academy' || role === 'coach' ? 'Studio' : 'Post clip'}</Link>} />
      <OfficialStrip max={3} dismissable={false} />

      {friends.length > 0 && (
        <section className="section" aria-label="Your circle">
          <div className="mono muted" style={{ marginBottom: 10 }}>Your circle · where they play</div>
          <div className="hscroll">
            {friends.map((p) => (
              <Link key={p.id} to={p.academyId && p.academyConfirmed ? `/academies/${p.academyId}` : `/passport/${p.id}`} className="card hover" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', minWidth: 200 }}>
                <Avatar src={p.photo} name={p.name} size={40} />
                <span style={{ minWidth: 0 }}><strong className="ellipsis" style={{ display: 'block' }}>{p.name}</strong><span className="muted ellipsis" style={{ display: 'block', fontSize: '.76rem' }}>{p.academyId && p.academyConfirmed ? 'Trains at an academy' : p.school ?? p.emirate}</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section" style={{ maxWidth: 560, marginInline: 'auto' }}>
        <div style={{ marginBottom: 14, overflowX: 'auto' }}>
          <Seg value={tab} onChange={setTab} label="Feed" options={[{ v: 'foryou', l: 'For you' }, { v: 'following', l: 'Following' }, { v: 'friends', l: 'Friends' }, { v: 'academies', l: 'Academies' }, { v: 'coaches', l: 'Coaches' }]} />
        </div>
        {pq.loading ? <Loading rows={3} /> : pq.error && !pq.data ? <ErrorNote msg={pq.error} retry={pq.reload} /> : feed.length === 0 ? (
          <Empty Icon={Users} title={tab === 'foryou' && !posts.length ? 'No posts yet' : 'Nothing here yet'} text={tab === 'foryou' && !posts.length ? 'Be the first. Academies, coaches and players post clips, runs and clinics here.' : 'Follow academies and coaches, or add friends from their Passports, and their posts show up here.'}
            action={<><Link to="/studio" className="btn btn-blade"><span className="shine" />Post something</Link><Link to="/academies" className="btn btn-ghost">Browse academies</Link></>} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18 }}>{feed.map((p) => <motion.div key={`${p.id}${p.campaignId ?? ''}`} layout="position"><PostCard post={p} friends={friends} /></motion.div>)}</div>
        )}
      </section>
    </div>
  );
}
