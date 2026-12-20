import { useState as useStateStrip } from 'react';
import { annFor, listAnnouncements } from '../lib/api';
import { useQuery } from '../lib/query';
import { useMe, useMyPlayer } from '../lib/me';
import { Link } from 'react-router-dom';
import { BadgeCheck, ExternalLink, Gift, Handshake, Megaphone, Newspaper, Pin, Sparkles, Trophy } from 'lucide-react';
import type { Announcement, AnnouncementKind } from '../data/types';
import { Wordmark } from './Wordmark';
import { ago } from '../lib/api';

export const KINDS: Record<AnnouncementKind, { label: string; Icon: typeof Newspaper }> = {
  news: { label: 'News', Icon: Newspaper },
  event: { label: 'Event', Icon: Trophy },
  collab: { label: 'Collaboration', Icon: Handshake },
  update: { label: 'App update', Icon: Sparkles },
  alert: { label: 'Important', Icon: Megaphone },
  offer: { label: 'Offer', Icon: Gift },
};

/* The official badge: TBR logo mark + "Trial by Rim" + verified tick. Only the app owner can post these. */
export function OfficialBadge({ size = 15 }: { size?: number }) {
  return (
    <span className="official-badge">
      <Wordmark size={size} />
      <BadgeCheck size={size + 1} className="official-tick" aria-label="Official" />
      <span className="official-chip">Official</span>
    </span>
  );
}

function CardLink({ a }: { a: Announcement }) {
  if (!a.linkUrl) return null;
  const label = a.linkLabel || 'Open';
  if (a.linkUrl.startsWith('/')) return <Link to={a.linkUrl} className="btn btn-blade btn-sm" style={{ marginTop: 14 }}><span className="shine" />{label}</Link>;
  return <a href={a.linkUrl} target="_blank" rel="noopener noreferrer" className="btn btn-blade btn-sm" style={{ marginTop: 14 }}><span className="shine" />{label}<ExternalLink size={14} aria-hidden="true" /></a>;
}

export function OfficialCard({ a, compact = false, onDismiss }: { a: Announcement; compact?: boolean; onDismiss?: () => void }) {
  const K = KINDS[a.kind] ?? KINDS.news;
  return (
    <article className={`official-card kind-${a.kind}`} aria-label={`Trial by Rim announcement: ${a.title}`}>
      <div className="row between" style={{ gap: 10, alignItems: 'center' }}>
        <OfficialBadge />
        <span className="mono muted" style={{ fontSize: '.7rem', whiteSpace: 'nowrap' }}>{a.pinned && <Pin size={11} style={{ display: 'inline', verticalAlign: -1 }} aria-label="Pinned" />} {ago(a.createdAt)}</span>
      </div>
      <div className="row" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
        <span className="official-kind"><K.Icon size={13} aria-hidden="true" />{K.label}</span>
      </div>
      <h3 className="official-title">{a.title}</h3>
      {a.body && <p className="official-body" style={compact ? { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : undefined}>{a.body}</p>}
      <div className="row wrap-row" style={{ gap: 10, alignItems: 'center' }}>
        <CardLink a={a} />
        {onDismiss && <button type="button" className="link-more" style={{ marginTop: 14 }} onClick={onDismiss}>Hide</button>}
      </div>
    </article>
  );
}

/* Latest official announcements for this person (pinned first). Used on Home and at the top of the Scene. */
const HIDDEN = 'tbr-ann-hidden';
export function OfficialStrip({ max = 2, days = 14, dismissable = true }: { max?: number; days?: number; dismissable?: boolean }) {
  const role = useMe((s) => s.role);
  const me = useMyPlayer();
  const q = useQuery('announcements', () => listAnnouncements(30), { every: 60000 });
  const [hidden, setHidden] = useStateStrip<string[]>(() => { try { return JSON.parse(localStorage.getItem(HIDDEN) ?? '[]'); } catch { return []; } });
  const cutoff = new Date(Date.now() - days * 864e5).toISOString();
  const list = annFor(q.data ?? [], role, me?.emirate).filter((a) => (a.pinned || a.createdAt > cutoff) && !hidden.includes(a.id)).slice(0, max);
  if (!list.length) return null;
  const hide = (id: string) => { const next = [...hidden, id].slice(-100); setHidden(next); try { localStorage.setItem(HIDDEN, JSON.stringify(next)); } catch { /* blocked */ } };
  return (
    <section className="section" aria-label="From Trial by Rim" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12, maxWidth: 720 }}>
      {list.map((a) => <OfficialCard key={a.id} a={a} compact onDismiss={dismissable && !a.pinned ? () => hide(a.id) : undefined} />)}
      <Link to="/news" className="link-more" style={{ justifySelf: 'start' }}>All TBR news</Link>
    </section>
  );
}
