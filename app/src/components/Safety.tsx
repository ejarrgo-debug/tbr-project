import { useState } from 'react';
import { Ban, FileText, Flag, LifeBuoy, MoreHorizontal, Shield, Trash2 } from 'lucide-react';
import { deleteMyAccount, listBlocked, reportContent, setBlock, type ReportReason, type ReportTarget } from '../lib/api';
import { useMe } from '../lib/me';
import { useApp } from '../lib/store';
import { Sheet } from './ui';

const REASONS: { v: ReportReason; l: string }[] = [
  { v: 'abuse', l: 'Bullying or harassment' },
  { v: 'hate', l: 'Hate or discrimination' },
  { v: 'sexual', l: 'Sexual or inappropriate content' },
  { v: 'violence', l: 'Violence or threats' },
  { v: 'minor_safety', l: 'A child may be at risk' },
  { v: 'spam', l: 'Spam or scam' },
  { v: 'fake', l: 'Fake profile or false results' },
  { v: 'other', l: 'Something else' },
];

/* Report form: goes to the TBR owner's inbox. */
export function ReportSheet({ open, onClose, target }: { open: boolean; onClose: () => void; target: ReportTarget }) {
  const { userId } = useMe();
  const toast = useApp((s) => s.toast);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async () => {
    if (!userId) return setErr('Sign in to report.');
    if (!reason) return setErr('Pick a reason.');
    setBusy(true); setErr('');
    try { await reportContent(target, reason, details, userId); toast('Thanks. TBR will review this within 24 hours.'); setReason(''); setDetails(''); onClose(); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  return (
    <Sheet open={open} onClose={onClose} label="Report">
      <div className="mono kicker">Report</div>
      <h2 className="display h3" style={{ margin: '8px 0 4px' }}>What's wrong with this?</h2>
      <p className="muted" style={{ fontSize: '.86rem', marginBottom: 12 }}>{target.label}. Reports are private. The person is not told who reported them.</p>
      <fieldset className="col" style={{ gap: 6, border: 0, padding: 0, margin: 0 }}>
        <legend className="sr-only">Reason</legend>
        {REASONS.map((r) => (
          <label key={r.v} className="list-row" style={{ cursor: 'pointer', minHeight: 48 }}>
            <input type="radio" name="report-reason" value={r.v} checked={reason === r.v} onChange={() => setReason(r.v)} />
            <span>{r.l}</span>
          </label>
        ))}
      </fieldset>
      <label className="col" style={{ gap: 6, marginTop: 12 }} htmlFor="rp-d"><span className="mono kicker">More detail (optional)</span>
        <textarea id="rp-d" className="input" rows={3} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} /></label>
      {err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}
      <button className="btn btn-blade btn-block" style={{ marginTop: 14 }} disabled={busy} onClick={send}><span className="shine" /><Flag size={16} aria-hidden="true" />{busy ? 'Sending…' : 'Send report'}</button>
    </Sheet>
  );
}

/* "More" button: report, and block the person behind it. */
export function MoreMenu({ target, ownerProfileId, ownerName }: { target: ReportTarget; ownerProfileId?: string | null; ownerName?: string }) {
  const { userId } = useMe();
  const toast = useApp((s) => s.toast);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (!userId) return null;
  const canBlock = !!ownerProfileId && ownerProfileId !== userId;
  return (
    <>
      <button className="icon-btn" aria-label={`More options for ${target.label}`} onClick={() => setMenu(true)}><MoreHorizontal size={18} aria-hidden="true" /></button>
      <Sheet open={menu} onClose={() => { setMenu(false); setConfirm(false); }} label="Options">
        <div className="mono kicker" style={{ marginBottom: 10 }}>Options</div>
        <button className="list-row" style={{ width: '100%', minHeight: 52, textAlign: 'start' }} onClick={() => { setMenu(false); setReport(true); }}><Flag size={18} aria-hidden="true" /><span>Report</span></button>
        {canBlock && !confirm && <button className="list-row" style={{ width: '100%', minHeight: 52, textAlign: 'start' }} onClick={() => setConfirm(true)}><Ban size={18} aria-hidden="true" /><span>Block {ownerName ?? 'this person'}</span></button>}
        {canBlock && confirm && (
          <div className="card" style={{ marginTop: 8 }}>
            <p style={{ fontSize: '.9rem' }}>You won't see posts from {ownerName ?? 'them'} any more. You can unblock in Account.</p>
            <button className="btn btn-blade btn-block" style={{ marginTop: 10 }} onClick={async () => { try { await setBlock(userId, ownerProfileId!, true); toast(`${ownerName ?? 'They'} blocked`); setMenu(false); setConfirm(false); } catch (e) { toast((e as Error).message); } }}><span className="shine" />Block</button>
          </div>
        )}
      </Sheet>
      <ReportSheet open={report} onClose={() => setReport(false)} target={target} />
    </>
  );
}

/* Account sheet extras: blocked list, legal links, delete account. */
export function AccountSafety({ onDeleted }: { onDeleted: () => void }) {
  const { userId } = useMe();
  const toast = useApp((s) => s.toast);
  const [showBlocked, setShowBlocked] = useState(false);
  const [blocked, setBlocked] = useState<{ id: string; name: string }[] | null>(null);
  const [del, setDel] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!userId) return null;
  const openBlocked = async () => { setShowBlocked((v) => !v); if (!blocked) setBlocked(await listBlocked()); };
  return (
    <div style={{ marginTop: 18 }}>
      <div className="mono kicker" style={{ marginBottom: 8 }}>Privacy and safety</div>
      <button className="list-row" style={{ width: '100%', minHeight: 48, textAlign: 'start' }} aria-expanded={showBlocked} onClick={openBlocked}><Ban size={17} aria-hidden="true" /><span style={{ flex: 1 }}>Blocked accounts</span></button>
      {showBlocked && (
        <div style={{ padding: '4px 4px 10px' }}>
          {blocked === null ? <p className="muted">Loading…</p> : blocked.length === 0 ? <p className="muted" style={{ fontSize: '.86rem' }}>You haven't blocked anyone.</p> : blocked.map((b) => (
            <div key={b.id} className="row between" style={{ padding: '6px 0' }}><span>{b.name}</span><button className="btn btn-ghost btn-sm" onClick={async () => { await setBlock(userId, b.id, false); setBlocked((l) => (l ?? []).filter((x) => x.id !== b.id)); toast(`${b.name} unblocked`); }}>Unblock</button></div>
          ))}
        </div>
      )}
      <a className="list-row" href="/privacy" style={{ minHeight: 48 }}><Shield size={17} aria-hidden="true" /><span>Privacy policy</span></a>
      <a className="list-row" href="/terms" style={{ minHeight: 48 }}><FileText size={17} aria-hidden="true" /><span>Terms and community rules</span></a>
      <a className="list-row" href="/support" style={{ minHeight: 48 }}><LifeBuoy size={17} aria-hidden="true" /><span>Help and support</span></a>
      {!del ? (
        <button className="list-row err" style={{ width: '100%', minHeight: 48, textAlign: 'start' }} onClick={() => setDel(true)}><Trash2 size={17} aria-hidden="true" /><span>Delete my account</span></button>
      ) : (
        <div className="card" style={{ marginTop: 8, borderColor: 'var(--blade)' }} role="group" aria-label="Delete account">
          <p style={{ fontSize: '.9rem' }}><strong>This can't be undone.</strong> Your account, Passports (including children's), games, posts, videos, photos, follows and requests are deleted for good.</p>
          <label className="col" style={{ gap: 6, marginTop: 10 }} htmlFor="del-c"><span className="mono kicker">Type DELETE to confirm</span>
            <input id="del-c" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" /></label>
          {err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => { setDel(false); setTyped(''); }}>Keep account</button>
            <button className="btn btn-blade" style={{ flex: 1 }} disabled={typed.trim().toUpperCase() !== 'DELETE' || busy} onClick={async () => {
              setBusy(true); setErr('');
              try { await deleteMyAccount(userId); toast('Your account was deleted'); onDeleted(); } catch (e) { setErr((e as Error).message); setBusy(false); }
            }}><span className="shine" />{busy ? 'Deleting…' : 'Delete for good'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
