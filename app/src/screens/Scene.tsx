import { motion } from 'motion/react';
import { Clapperboard, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ME, PLAYERS, academy } from '../data/mock';
import { ACADEMY_PROFILE, adMatches, friendsAt, type Post } from '../data/social';
import { useApp } from '../lib/store';
import { Avatar, DemoFlag, PageHead, Seg } from '../components/ui';
import { PostCard } from '../components/social';

type Tab = 'foryou' | 'following' | 'friends' | 'academies' | 'coaches';

export default function Scene() {
  const { posts, following, friends, role } = useApp();
  const [tab, setTab] = useState<Tab>('foryou');

  const feed = useMemo(() => {
    const isFriendPost = (p: Post) => (p.by.kind === 'player' && friends.includes(p.by.id)) || (p.by.kind === 'academy' && friendsAt(p.by.id, friends).length > 0);
    const organic = posts.filter((p) => !p.sponsored || p.mine);
    const ads = posts.filter((p) => p.sponsored && !p.mine && adMatches(p.sponsored, { emirate: ME.emirate, age: ME.age, rating: 1586 }));
    let list: Post[];
    if (tab === 'following') list = organic.filter((p) => following.includes(p.by.id) || (p.by.kind === 'player' && friends.includes(p.by.id)));
    else if (tab === 'friends') list = organic.filter(isFriendPost);
    else if (tab === 'academies') list = organic.filter((p) => p.by.kind === 'academy');
    else if (tab === 'coaches') list = organic.filter((p) => p.by.kind === 'coach');
    else {
      // For you: friends' content and your own academy first, then the rest. One labelled ad after every 4 posts.
      list = [...organic].sort((a, b) => Number(isFriendPost(b) || b.by.id === ME.academyId) - Number(isFriendPost(a) || a.by.id === ME.academyId));
      const out: Post[] = [];
      list.forEach((p, i) => { out.push(p); if ((i + 1) % 4 === 0 && ads[Math.floor(i / 4)]) out.push(ads[Math.floor(i / 4)]); });
      return out;
    }
    return list;
  }, [posts, tab, following, friends]);

  const circle = friends.map((id) => PLAYERS.find((p) => p.id === id)!).filter(Boolean);

  return (
    <div className="page">
      <PageHead kicker="The Scene" title="Where the game" accent="lives." sub="Academy runs, coach clinics and your friends’ highlights. Everything here leads somewhere: a trial, a group, a Passport."
        right={<Link to="/studio" className="btn btn-blade btn-sm"><span className="shine" /><Clapperboard size={15} aria-hidden="true" />{role === 'academy' || role === 'coach' ? 'Studio' : 'Post clip'}</Link>} />

      <section className="section" aria-label="Your circle">
        <div className="row between" style={{ marginBottom: 10 }}><span className="mono muted">Your circle · where they play</span><DemoFlag /></div>
        <div className="hscroll">
          {circle.map((p) => {
            const a = academy(p.academyId);
            return (
              <Link key={p.id} to={a ? `/academies/${a.id}` : `/passport/${p.id}`} className="card hover" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', minWidth: 210 }}>
                <Avatar name={p.name} size={40} />
                <span style={{ minWidth: 0 }}><strong className="ellipsis" style={{ display: 'block' }}>{p.name}</strong><span className="muted ellipsis" style={{ display: 'block', fontSize: '.76rem' }}>{a ? a.name : p.school}</span></span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section" style={{ maxWidth: 560, marginInline: 'auto' }}>
        <div style={{ marginBottom: 14, overflowX: 'auto' }}>
          <Seg value={tab} onChange={setTab} label="Feed" options={[{ v: 'foryou', l: 'For you' }, { v: 'following', l: 'Following' }, { v: 'friends', l: 'Friends' }, { v: 'academies', l: 'Academies' }, { v: 'coaches', l: 'Coaches' }]} />
        </div>
        {feed.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 32 }}>
            <Users size={28} className="muted" aria-hidden="true" />
            <p style={{ fontWeight: 700, margin: '12px 0 4px' }}>Nothing here yet</p>
            <p className="muted">Follow academies and coaches, or add friends from their Passports, and their posts show up here.</p>
            <Link to="/academies" className="btn btn-blade" style={{ marginTop: 14 }}><span className="shine" />Browse academies</Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 18 }}>
            {feed.map((p) => <motion.div key={p.id} layout="position"><PostCard post={p} /></motion.div>)}
          </div>
        )}
        <p className="muted" style={{ textAlign: 'center', fontSize: '.76rem', marginTop: 18 }}>Sample clips are placeholders. Real posts play the video the academy or coach uploads. {Object.keys(ACADEMY_PROFILE).length} demo academies.</p>
      </section>
    </div>
  );
}
