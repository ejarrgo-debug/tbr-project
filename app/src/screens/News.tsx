import { Megaphone } from 'lucide-react';
import { annFor, listAnnouncements } from '../lib/api';
import { useQuery } from '../lib/query';
import { useMe, useMyPlayer } from '../lib/me';
import { OfficialCard } from '../components/Official';
import { Empty, ErrorNote, Loading, PageHead } from '../components/ui';

/* Every official announcement from Trial by Rim that applies to you. */
export default function News() {
  const { role } = useMe();
  const me = useMyPlayer();
  const q = useQuery('announcements', () => listAnnouncements(50), { every: 60000 });
  const list = annFor(q.data ?? [], role, me?.emirate);
  return (
    <div className="page">
      <PageHead kicker="Trial by Rim" title="News and" accent="announcements." sub="Official news, events, collaborations and app updates from the TBR team." />
      <section className="section" style={{ maxWidth: 640 }}>
        {q.loading ? <Loading rows={3} /> : q.error && !q.data ? <ErrorNote msg={q.error} retry={q.reload} /> : list.length === 0 ? (
          <Empty Icon={Megaphone} title="No announcements yet" text="When the TBR team posts news, events or collaborations, they show up here and in your notifications." />
        ) : <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 14 }}>{list.map((a) => <OfficialCard key={a.id} a={a} />)}</div>}
      </section>
    </div>
  );
}
