import { Bookmark, BookmarkCheck, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pick } from '../components/forms';
import { Avatar, Empty, ErrorNote, Loading, PageHead, Provisional, Seg, TierTag } from '../components/ui';
import { POSITIONS, emirates } from '../data/content';
import { listPlayers, listShortlist, setShortlist } from '../lib/api';
import { useMe } from '../lib/me';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';

export default function TalentRadar() {
  const { userId } = useMe();
  const toast = useApp((s) => s.toast);
  const [tab, setTab] = useState<'search' | 'shortlist'>('search');
  const [q, setQ] = useState(''); const [em, setEm] = useState('All'); const [pos, setPos] = useState('All'); const [age, setAge] = useState('25'); const [min, setMin] = useState('0');
  const sl = useQuery('shortlist', listShortlist);
  const res = useQuery(tab === 'search' ? `radar:${q}:${em}:${pos}:${age}:${min}` : `radar:sl:${(sl.data ?? []).join()}`, () => (tab === 'search' ? listPlayers({ q, emirate: em, position: pos, maxAge: Number(age), minRating: Number(min) || undefined, limit: 60 }) : listPlayers({ ids: sl.data ?? [] })));
  const list = res.data ?? [];
  const mark = new Set(sl.data ?? []);
  return (
    <div className="page">
      <PageHead kicker="Talent radar" title="Find the next" accent="one." sub="Public Passports only. Ratings come from confirmed games, so you can trust the number." />
      <div className="section"><Seg value={tab} onChange={setTab} label="Radar" options={[{ v: 'search', l: 'Search' }, { v: 'shortlist', l: `Shortlist${mark.size ? ` · ${mark.size}` : ''}` }]} /></div>
      {tab === 'search' && (
        <div className="grid g2" style={{ gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          <div className="search" style={{ gridColumn: '1 / -1' }}><Search size={18} aria-hidden="true" /><input className="input" aria-label="Search by name" placeholder="Name or handle" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Pick id="rd-e" label="Emirate" value={em} set={setEm} options={['All', ...emirates]} />
          <Pick id="rd-p" label="Position" value={pos} set={setPos} options={['All', ...POSITIONS]} />
          <Pick id="rd-a" label="Up to age" value={age} set={setAge} options={['12', '14', '16', '18', '25', '70']} />
          <Pick id="rd-r" label="Min rating" value={min} set={setMin} options={['0', '1200', '1400', '1600', '1800']} />
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        {res.loading ? <Loading /> : res.error && !res.data ? <ErrorNote msg={res.error} retry={res.reload} /> : list.length === 0 ? <Empty title={tab === 'search' ? 'No players match' : 'Your shortlist is empty'} text={tab === 'search' ? 'Loosen a filter. Only players with public Passports appear.' : 'Tap the bookmark on a player to keep them here.'} /> : (
          <div className="card">{list.map((p) => (
            <div key={p.id} className="list-row">
              <Link to={`/passport/${p.id}`} className="row" style={{ gap: 12, flex: 1, minWidth: 0 }}><Avatar src={p.photo} name={p.name} size={42} /><span style={{ minWidth: 0 }}><strong className="ellipsis" style={{ display: 'block' }}>{p.name}</strong><span className="muted ellipsis" style={{ display: 'block', fontSize: '.78rem' }}>{[p.position, p.heightCm ? `${p.heightCm}cm` : '', `${p.age}y`, p.emirate].filter(Boolean).join(' · ')}</span>{p.games < 5 && <span style={{ display: 'block', marginTop: 4 }}><Provisional games={p.games} /></span>}</span></Link>
              <span style={{ textAlign: 'end' }}><span className="display tnum" style={{ display: 'block' }}>{p.rating1v1}</span><TierTag rating={p.rating1v1} /></span>
              <button className="icon-btn" aria-pressed={mark.has(p.id)} aria-label={mark.has(p.id) ? `Remove ${p.name} from shortlist` : `Shortlist ${p.name}`} onClick={async () => { try { await setShortlist(userId!, p.id, !mark.has(p.id)); toast(mark.has(p.id) ? 'Removed' : 'Shortlisted'); } catch (e) { toast((e as Error).message); } }}>{mark.has(p.id) ? <BookmarkCheck size={20} color="#e8c46a" aria-hidden="true" /> : <Bookmark size={20} aria-hidden="true" />}</button>
            </div>
          ))}</div>
        )}
      </div>
    </div>
  );
}
