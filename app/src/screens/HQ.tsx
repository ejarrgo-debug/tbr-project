import { useState } from 'react';
import { Pin, PinOff, Send, Trash2 } from 'lucide-react';
import type { Announcement, AnnouncementKind } from '../data/types';
import { emirates } from '../data/content';
import { adminOverview, createAnnouncement, deleteAnnouncement, listAnnouncements, updateAnnouncement } from '../lib/api';
import { invalidate, useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import { KINDS, OfficialCard } from '../components/Official';
import { Area, Field, Pick, Text } from '../components/forms';
import { Empty, ErrorNote, Loading, PageHead, Seg } from '../components/ui';
import { OwnerInbox } from '../components/OwnerInbox';
import { OwnerOverview, OwnerUsers, OwnerActivity } from '../components/OwnerPanels';
import { Link } from 'react-router-dom';

const AUDIENCES: { v: string; l: string }[] = [
  { v: 'all', l: 'Everyone' }, { v: 'player', l: 'Players' }, { v: 'parent', l: 'Parents' },
  { v: 'coach', l: 'Coaches' }, { v: 'academy', l: 'Academies' }, { v: 'scout', l: 'Scouts' },
];
const PAGES: { v: string; l: string }[] = [
  { v: '', l: 'No button' }, { v: '/events', l: 'Events' }, { v: '/runs', l: 'Runs' }, { v: '/academies', l: 'Academies' },
  { v: '/coaches', l: 'Coaches' }, { v: '/scene', l: 'The Scene' }, { v: '/rankings', l: 'Rankings' }, { v: '/groups', l: 'Hoop groups' }, { v: 'url', l: 'A website link' },
];
const blank = { kind: 'news' as AnnouncementKind, title: '', body: '', page: '', url: '', label: '', audience: 'all', emirate: '', pinned: false, expires: '' };

/* TBR HQ: only the app owner sees this page. Announcements posted here appear for everyone
   with the official Trial by Rim badge: on Home, at the top of the Scene and in notifications. */
export default function HQ() {
  const toast = useApp((s) => s.toast);
  const ov = useQuery('overview', adminOverview, { every: 60000 });
  const [tab, setTab] = useState<'overview' | 'announce' | 'users' | 'activity' | 'inbox'>('overview');
  const list = useQuery('announcements', () => listAnnouncements(50));
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const set = <K extends keyof typeof blank>(k: K) => (v: (typeof blank)[K]) => setF((x) => ({ ...x, [k]: v }));

  const link = f.page === 'url' ? f.url.trim() : f.page;
  const preview: Announcement = { id: 'preview', kind: f.kind, title: f.title || 'Your headline', body: f.body, linkUrl: link || undefined, linkLabel: f.label || undefined, audience: f.audience as Announcement['audience'], pinned: f.pinned, createdAt: new Date().toISOString() };

  async function post() {
    setErr('');
    if (f.title.trim().length < 3) return setErr('Write a headline (at least 3 characters).');
    if (f.page === 'url' && !/^https:\/\/\S+\.\S+/.test(link)) return setErr('Website links must start with https://');
    if (f.expires && new Date(f.expires) <= new Date()) return setErr('Pick an end date in the future.');
    setBusy(true);
    try {
      await createAnnouncement({ kind: f.kind, title: f.title.trim(), body: f.body.trim(), link_url: link || null, link_label: link ? (f.label.trim() || null) : null, audience: f.audience, emirate: f.emirate || null, pinned: f.pinned, expires_at: f.expires ? new Date(`${f.expires}T23:59:59`).toISOString() : null });
      toast('Announcement sent to everyone');
      setF(blank); invalidate('announcements');
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <div className="page">
      <PageHead kicker="TBR HQ · owner only" title="Your app," accent="live." sub="Everything happening in TBR: who joined, who is active, what they use and what they post. Post official announcements from the Announce tab." />

      <div className="row wrap-row section" style={{ gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Seg label="Owner sections" value={tab} onChange={setTab} options={[{ v: 'overview', l: 'Overview' }, { v: 'users', l: 'Users' }, { v: 'activity', l: 'Activity' }, { v: 'inbox', l: 'Inbox' }, { v: 'announce', l: 'Announce' }]} />
        <Link to="/" className="link-more">Open the app as a user</Link>
      </div>
      {tab === 'inbox' && <OwnerInbox />}
      {tab !== 'announce' && tab !== 'inbox' && (ov.loading && !ov.data ? <Loading rows={4} /> : ov.error && !ov.data ? <ErrorNote msg={ov.error} retry={ov.reload} /> : ov.data ? (
        tab === 'overview' ? <OwnerOverview o={ov.data} /> : tab === 'users' ? <OwnerUsers /> : <OwnerActivity o={ov.data} />
      ) : null)}
      {tab === 'announce' && (<>
      <div className="grid lg-split section" style={{ gap: 24, alignItems: 'start' }}>
        <section className="card col" style={{ gap: 12 }} aria-label="New announcement">
          <h2 className="display h3">New announcement</h2>
          <div className="field"><span className="mono kicker">Type</span>
            <div className="row wrap-row" style={{ gap: 8, marginTop: 6 }} role="radiogroup" aria-label="Type">
              {(Object.keys(KINDS) as AnnouncementKind[]).map((k) => { const K = KINDS[k]; return (
                <button key={k} type="button" role="radio" aria-checked={f.kind === k} className={`chip${f.kind === k ? ' on' : ''}`} style={{ minHeight: 36 }} onClick={() => set('kind')(k)}><K.Icon size={14} aria-hidden="true" />{K.label}</button>
              ); })}
            </div>
          </div>
          <Text id="hq-title" label="Headline" value={f.title} set={set('title')} maxLength={80} placeholder="e.g. TBR Summer League registration is open" />
          <Area id="hq-body" label="Message" value={f.body} set={set('body')} maxLength={1000} placeholder="Details: dates, place, who it's for, how to join." />
          <Field label="Button" id="hq-page">
            <select id="hq-page" className="input" value={f.page} onChange={(e) => set('page')(e.target.value)}>{PAGES.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}</select>
          </Field>
          {f.page === 'url' && <Text id="hq-url" label="Website link" value={f.url} set={set('url')} type="url" placeholder="https://…" maxLength={300} />}
          {f.page && <Text id="hq-label" label="Button text (optional)" value={f.label} set={set('label')} maxLength={30} placeholder="e.g. Register now" />}
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 12 }}>
            <Field label="Who sees it" id="hq-aud"><select id="hq-aud" className="input" value={f.audience} onChange={(e) => set('audience')(e.target.value)}>{AUDIENCES.map((a) => <option key={a.v} value={a.v}>{a.l}</option>)}</select></Field>
            <Pick id="hq-em" label="Emirate" value={f.emirate} set={set('emirate')} options={emirates} placeholder="All UAE" />
          </div>
          <Text id="hq-exp" label="Hide after (optional)" value={f.expires} set={set('expires')} type="date" />
          <label className="row" style={{ gap: 10, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={f.pinned} onChange={(e) => set('pinned')(e.target.checked)} style={{ width: 20, height: 20, accentColor: 'var(--blade)' }} />Pin to the top of Home and the Scene</label>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-blade" disabled={busy} onClick={() => void post()}><span className="shine" /><Send size={16} aria-hidden="true" />{busy ? 'Sending…' : 'Send to everyone'}</button>
        </section>

        <section aria-label="Preview">
          <div className="mono kicker" style={{ marginBottom: 10 }}>Preview · how people will see it</div>
          <OfficialCard a={preview} />
        </section>
      </div>

      <section className="section">
        <h2 className="display h3" style={{ marginBottom: 12 }}>Sent announcements</h2>
        {list.loading ? <Loading rows={2} /> : (list.data ?? []).length === 0 ? <Empty title="Nothing sent yet" text="Your first announcement will show up here." /> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 14, maxWidth: 640 }}>
            {(list.data ?? []).map((a) => (
              <div key={a.id}>
                <OfficialCard a={a} compact />
                <div className="row wrap-row" style={{ gap: 8, marginTop: 8 }}>
                  <span className="tag">{AUDIENCES.find((x) => x.v === a.audience)?.l ?? 'Everyone'}{a.emirate ? ` · ${a.emirate}` : ''}</span>
                  <button className="btn btn-ghost btn-sm" onClick={async () => { try { await updateAnnouncement(a.id, { pinned: !a.pinned }); invalidate('announcements'); toast(a.pinned ? 'Unpinned' : 'Pinned'); } catch (e) { toast((e as Error).message); } }}>{a.pinned ? <PinOff size={14} aria-hidden="true" /> : <Pin size={14} aria-hidden="true" />}{a.pinned ? 'Unpin' : 'Pin'}</button>
                  {confirmDel === a.id
                    ? <button className="btn btn-blade btn-sm" onClick={async () => { try { await deleteAnnouncement(a.id); invalidate('announcements'); toast('Announcement deleted'); } catch (e) { toast((e as Error).message); } setConfirmDel(null); }}><Trash2 size={14} aria-hidden="true" />Tap again to delete</button>
                    : <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDel(a.id)}><Trash2 size={14} aria-hidden="true" />Delete</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      </>)}
    </div>
  );
}
