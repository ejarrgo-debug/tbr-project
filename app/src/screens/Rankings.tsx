import { Crown } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Provisional, Seg, TierTag } from '../components/ui';
import { emirates } from '../data/content';
import { listPlayers } from '../lib/api';
import { useMe } from '../lib/me';
import { useQuery } from '../lib/query';

const AGES = [{ v: 'all', l: 'All ages', max: undefined, min: undefined }, { v: 'u14', l: 'U14', max: 13, min: undefined }, { v: 'u18', l: 'U16–18', max: 18, min: 14 }, { v: 'adult', l: 'Adults', max: undefined, min: 19 }];

export default function Rankings() {
  const [em, setEm] = useState('All'); const [age, setAge] = useState('all');
  const a = AGES.find((x) => x.v === age)!;
  const { players } = useMe();
  const mine = players.map((p) => p.id);
  const q = useQuery(`rank:${em}:${age}`, () => listPlayers({ emirate: em, maxAge: a.max, minAge: a.min, limit: 100 }));
  const list = (q.data ?? []).filter((p) => p.games > 0);
  const unranked = (q.data ?? []).length - list.length;
  return (
    <div className="page">
      <PageHead kicker="TBR rankings" title="The ladder." accent="Earn your spot." sub="Only confirmed games count. Players with fewer than 5 games are marked provisional." />
      <div className="chips" style={{ marginTop: 14 }}>{(['All', ...emirates]).map((e) => <button key={e} className={`chip${em === e ? ' on' : ''}`} aria-pressed={em === e} onClick={() => setEm(e)}>{e}</button>)}</div>
      <div style={{ marginTop: 12, overflowX: 'auto' }}><Seg value={age} onChange={setAge} label="Age group" options={AGES.map((x) => ({ v: x.v, l: x.l }))} /></div>
      <div style={{ marginTop: 16 }}>
        {q.loading ? <Loading rows={4} /> : q.error && !q.data ? <ErrorNote msg={q.error} retry={q.reload} /> : list.length === 0 ? (
          <Empty Icon={Crown} title="Nobody is ranked yet" text={unranked ? `${unranked} player${unranked === 1 ? ' has' : 's have'} a Passport but no confirmed games. The first confirmed 1v1 puts you on the ladder.` : 'Create a Passport and play a confirmed 1v1 to appear here.'} action={<Link className="btn btn-blade" to="/play">Find an opponent</Link>} />
        ) : (
          <div className="card">
            {list.map((p, i) => (
              <Link key={p.id} to={`/passport/${p.id}`} className="list-row" style={mine.includes(p.id) ? { background: 'rgba(227,24,44,.08)' } : undefined}>
                <span className={`rank-num${i < 3 ? ' top' : ''}`}>{i + 1}</span>
                <Avatar src={p.photo} name={p.name} size={40} />
                <span className="grow" style={{ minWidth: 0 }}><span className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>{p.name}{mine.includes(p.id) && <span className="tag blade" style={{ marginInlineStart: 8 }}>You</span>}</span><span className="muted ellipsis" style={{ display: 'block', fontSize: '.78rem' }}>{p.emirate ?? 'UAE'} · {p.age}y · {p.wins}–{p.games - p.wins}</span>{p.games < 5 && <span style={{ display: 'block', marginTop: 4 }}><Provisional games={p.games} /></span>}</span>
                <span style={{ textAlign: 'end' }}><span className="display tnum" style={{ fontSize: '1.3rem', display: 'block' }}>{p.rating1v1}</span><TierTag rating={p.rating1v1} /></span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
