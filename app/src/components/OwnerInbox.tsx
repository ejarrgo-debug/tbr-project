import { Check, Flag, LifeBuoy, RotateCcw, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminInbox, adminRemovePost, closeInbox, type InboxReport } from '../lib/api';
import { useQuery } from '../lib/query';
import { useApp } from '../lib/store';
import { Empty, ErrorNote, Loading } from './ui';

const REASON: Record<string, string> = { abuse: 'Bullying or harassment', hate: 'Hate or discrimination', sexual: 'Sexual or inappropriate', violence: 'Violence or threats', minor_safety: 'Child safety', spam: 'Spam or scam', fake: 'Fake profile or results', other: 'Other' };
const KIND: Record<string, string> = { help: 'Help request', delete_account: 'Account deletion request', privacy: 'Privacy request', other: 'Message' };
const when = (s: string) => new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const linkFor = (r: InboxReport) => r.target_kind === 'player' ? `/passport/${r.target_id}` : r.target_kind === 'coach' ? `/coaches/${r.target_id}` : r.target_kind === 'academy' ? `/academies/${r.target_id}` : r.target_kind === 'post' ? '/scene' : null;

/* Owner inbox: reports from users and messages from the support page. Apple and Google expect reports handled within 24 hours. */
export function OwnerInbox() {
  const q = useQuery('inbox', adminInbox, { every: 60000 });
  const toast = useApp((s) => s.toast);
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); q.reload(); } catch (e) { toast((e as Error).message); } };
  if (q.loading && !q.data) return <Loading rows={3} />;
  if (q.error && !q.data) return <ErrorNote msg={q.error} retry={q.reload} />;
  const reports = q.data?.reports ?? [], support = q.data?.support ?? [];
  const openR = reports.filter((r) => r.status === 'open').length, openS = support.filter((s) => s.status === 'open').length;
  return (
    <div className="grid owner-two" style={{ gap: 16 }}>
      <section className="card">
        <div className="row between"><h2 className="display h3 row" style={{ gap: 8 }}><Flag size={18} aria-hidden="true" />Reports</h2><span className={`tag${openR ? ' gold' : ''}`}>{openR} open</span></div>
        <p className="muted" style={{ fontSize: '.84rem', margin: '6px 0 10px' }}>Check each one within 24 hours. Remove what breaks the rules, then mark it done.</p>
        {reports.length === 0 ? <Empty title="No reports" text="When someone reports a post or profile, it shows here." /> : reports.map((r) => {
          const to = linkFor(r);
          return (
            <div key={r.id} className="list-row" style={{ alignItems: 'flex-start', opacity: r.status === 'closed' ? 0.55 : 1 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>{REASON[r.reason] ?? r.reason}</strong>
                <div className="muted" style={{ fontSize: '.82rem' }}>{r.target_label ?? r.target_kind} · {when(r.created_at)}{r.reporter ? ` · by ${r.reporter}` : ''}</div>
                {r.details && <p style={{ fontSize: '.86rem', marginTop: 4 }}>“{r.details}”</p>}
                <div className="row wrap-row" style={{ gap: 8, marginTop: 8 }}>
                  {to && <Link className="btn btn-ghost btn-sm" to={to}>Open</Link>}
                  {r.target_kind === 'post' && r.status === 'open' && <button className="btn btn-ghost btn-sm" onClick={() => act(async () => { await adminRemovePost(r.target_id); await closeInbox('reports', r.id); }, 'Post removed')}><Trash2 size={14} aria-hidden="true" />Remove post</button>}
                  {r.status === 'open'
                    ? <button className="btn btn-ghost btn-sm" onClick={() => act(() => closeInbox('reports', r.id), 'Marked done')}><Check size={14} aria-hidden="true" />Done</button>
                    : <button className="btn btn-ghost btn-sm" onClick={() => act(() => closeInbox('reports', r.id, 'open'), 'Reopened')}><RotateCcw size={14} aria-hidden="true" />Reopen</button>}
                </div>
              </div>
            </div>
          );
        })}
      </section>
      <section className="card">
        <div className="row between"><h2 className="display h3 row" style={{ gap: 8 }}><LifeBuoy size={18} aria-hidden="true" />Support messages</h2><span className={`tag${openS ? ' gold' : ''}`}>{openS} open</span></div>
        <p className="muted" style={{ fontSize: '.84rem', margin: '6px 0 10px' }}>From the support and account deletion pages. Reply by email.</p>
        {support.length === 0 ? <Empty title="No messages" text="Messages from the support page show here." /> : support.map((s) => (
          <div key={s.id} className="list-row" style={{ alignItems: 'flex-start', opacity: s.status === 'closed' ? 0.55 : 1 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong>{KIND[s.kind] ?? s.kind}</strong>
              <div className="muted ellipsis" style={{ fontSize: '.82rem' }} data-no-tr>{[s.name, s.email].filter(Boolean).join(' · ')} · {when(s.created_at)}</div>
              <p style={{ fontSize: '.86rem', marginTop: 4, whiteSpace: 'pre-wrap' }} data-no-tr>{s.message}</p>
              <div className="row wrap-row" style={{ gap: 8, marginTop: 8 }}>
                <a className="btn btn-ghost btn-sm" href={`mailto:${s.email}?subject=${encodeURIComponent('TBR support')}`}>Reply by email</a>
                {s.status === 'open'
                  ? <button className="btn btn-ghost btn-sm" onClick={() => act(() => closeInbox('support_requests', s.id), 'Marked done')}><Check size={14} aria-hidden="true" />Done</button>
                  : <button className="btn btn-ghost btn-sm" onClick={() => act(() => closeInbox('support_requests', s.id, 'open'), 'Reopened')}><RotateCcw size={14} aria-hidden="true" />Reopen</button>}
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
