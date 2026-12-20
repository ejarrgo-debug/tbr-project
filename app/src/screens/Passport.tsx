import { Wordmark } from '../components/Wordmark';
import { MoreMenu } from '../components/Safety';
import { PhotoPicker } from '../components/PhotoPicker';
import { LOGO } from '../lib/assets';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, BookmarkCheck, Crown, Globe, Plane, RotateCcw, School, Share2, ShieldCheck, Swords, UserCheck, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Academy, Player } from '../data/types';
import { SKILL_LABELS } from '../data/content';
import { Avatar, Empty, ErrorNote, Loading, Provisional, Radar, RatingRing, Rise, Seg, SkillBar, Sparkline, Stagger, Tilt, TierTag, Verifications } from '../components/ui';
import { Area, Field, Pick, Text } from '../components/forms';
import { Sheet } from '../components/ui';
import { acceptFriend, addMove, claimAcademy, followCounts, friendly, getAcademy, listFollows, setFollow, getPlayerDetail, listAcademies, listFriendships, listShortlist, removeFriend, requestFriend, saveEvaluation, saveTest, sendChallenge, setShortlist, updatePlayer } from '../lib/api';
import { useMe, useMyPlayer } from '../lib/me';
import { useQuery } from '../lib/query';
import { PRESET_TESTS, POSITIONS, emirates } from '../data/content';
import { stakes } from '../lib/rating';
import { useApp } from '../lib/store';

function QR({ text, size = 120 }: { text: string; size?: number }) {
  const cells = useMemo(() => {
    let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const n = 21, out: boolean[] = [];
    for (let i = 0; i < n * n; i++) { h = (h * 1103515245 + 12345) >>> 0; out.push((h >> 16) % 2 === 0); }
    return { n, out };
  }, [text]);
  const s = size / cells.n;
  const finder = (x: number, y: number) => (<g key={`${x}${y}`}><rect x={x * s} y={y * s} width={7 * s} height={7 * s} fill="#0d0d10" /><rect x={(x + 1) * s} y={(y + 1) * s} width={5 * s} height={5 * s} fill="#eeeae2" /><rect x={(x + 2) * s} y={(y + 2) * s} width={3 * s} height={3 * s} fill="#0d0d10" /></g>);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Passport share code" style={{ background: '#eeeae2', padding: 6, boxSizing: 'content-box' }}>
      {cells.out.map((on, i) => { const x = i % cells.n, y = Math.floor(i / cells.n); if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) return null; return on ? <rect key={i} x={x * s} y={y * s} width={s} height={s} fill="#0d0d10" /> : null; })}
      {finder(0, 0)}{finder(14, 0)}{finder(0, 14)}
    </svg>
  );
}

function IdCard({ p, rating, ac, editable }: { p: Player; rating: number; ac?: Academy; editable?: boolean }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <Tilt max={8}>
      <motion.div animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} style={{ transformStyle: 'preserve-3d', position: 'relative', aspectRatio: '1.586', maxWidth: 460, width: '100%' }}>
        {/* front */}
        <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(135deg, #1a1a21 0%, #0b0b0f 55%, #2a0509 100%)', border: '1px solid rgba(233,233,238,.18)', boxShadow: '0 30px 80px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.12)', padding: 18, display: 'flex', flexDirection: 'column' }}>
          <div aria-hidden="true" style={{ position: 'absolute', width: '160%', height: 46, background: 'var(--blade)', rotate: '-17deg', left: '-30%', top: '58%', opacity: 0.9, boxShadow: '0 0 40px rgba(227,24,44,.6)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', right: -30, top: -20, fontFamily: 'var(--display)', fontWeight: 900, fontStyle: 'italic', fontSize: 180, lineHeight: 1, color: 'rgba(233,233,238,.04)' }}>{p.position ?? ''}</div>
          <div className="row between" style={{ position: 'relative' }}>
            <span className="row" style={{ gap: 8, alignItems: 'center' }}><img src={LOGO} alt="" style={{ height: 26, width: 'auto' }} /><Wordmark size={15} /></span>
            <span className="mono" style={{ fontSize: '.6rem', color: 'var(--chrome-2)' }}>TBR PASSPORT · UAE</span>
          </div>
          <div className="row" style={{ marginTop: 'auto', position: 'relative', alignItems: 'flex-end', gap: 14 }}>
            {editable ? <PhotoPicker name={p.name} src={p.photo} size={68} ring target={{ kind: 'player', id: p.id }} /> : <Avatar src={p.photo} name={p.name} size={68} ring />}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="display chrome-text" style={{ fontSize: 'clamp(1.1rem, 4.6vw, 1.9rem)', fontStretch: '88%', lineHeight: 0.95, overflowWrap: 'anywhere', paddingInlineEnd: 4 }}>{p.name}</div>
              <div className="mono" style={{ color: 'var(--chrome-2)', fontSize: '.62rem', marginTop: 4 }}>{[p.position, p.heightCm ? `${p.heightCm}cm` : '', `${p.age}y`, p.emirate].filter(Boolean).join(' · ')}</div>
            </div>
            <div style={{ textAlign: 'end' }}><div className="display" style={{ fontSize: '2rem', color: '#fff' }}>{rating}</div><div className="mono" style={{ fontSize: '.55rem', color: 'var(--chrome-2)' }}>1V1 RTG</div></div>
          </div>
          <div className="row between" style={{ position: 'relative', marginTop: 12, fontSize: '.62rem' }}>
            <span className="mono" style={{ color: 'var(--chrome-2)' }}>{ac?.name ?? 'Independent'}</span>
            <span className="mono" style={{ color: p.verifications.length ? 'var(--win)' : 'var(--steel)' }}>{p.verifications.length ? '● VERIFIED' : '○ UNVERIFIED'}</span>
          </div>
        </div>
        {/* back */}
        <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', rotate: 'y 180deg', borderRadius: 14, overflow: 'hidden', background: 'var(--bone)', color: 'var(--ink)', padding: 18, display: 'flex', gap: 16, alignItems: 'center' }}>
          <QR text={p.handle} size={110} />
          <div style={{ minWidth: 0 }}>
            <div className="mono" style={{ color: '#55524c', fontSize: '.62rem' }}>Scan to verify</div>
            <div className="display" style={{ fontSize: '1.4rem', margin: '6px 0' }}>{p.handle}</div>
            <div style={{ fontSize: '.78rem', color: '#55524c', lineHeight: 1.4 }}>ID {p.id.slice(0, 8).toUpperCase()}-{p.born}-{(p.emirate ?? 'UAE').slice(0, 3).toUpperCase()}<br />Record travels with the player: academy, school or country.</div>
          </div>
        </div>
      </motion.div>
      <button className="link-more" onClick={() => setFlipped((f) => !f)} style={{ marginTop: 6 }}><RotateCcw size={14} aria-hidden="true" /> Flip card</button>
    </Tilt>
  );
}

type Tab = 'overview' | 'games' | 'evals' | 'tests' | 'journey';

export default function Passport() {
  const { id } = useParams();
  const mine = useMyPlayer();
  const { userId, role, coach, academies, players } = useMe();
  const nav = useNavigate();
  const pid = id ?? mine?.id;
  const q = useQuery(pid ? `passport:${pid}` : null, () => getPlayerDetail(pid!));
  const acq = useQuery(q.data?.player.academyId ? `academy:${q.data.player.academyId}` : null, () => getAcademy(q.data!.player.academyId!));
  const [tab, setTab] = useState<Tab>('overview');
  const toast = useApp((s) => s.toast);
  const [edit, setEdit] = useState<'profile' | 'test' | 'move' | 'eval' | 'academy' | null>(null);
  const fr = useQuery(mine ? `friends:${mine.id}` : null, () => listFriendships(players.map((p) => p.id)));
  const fcq = useQuery('followcounts', followCounts);
  const flq = useQuery(userId ? 'follows' : null, listFollows);
  const sl = useQuery(role === 'scout' || role === 'academy' || role === 'coach' ? 'shortlist' : null, listShortlist);

  if (!pid) return <div className="page"><Empty title="No Passport yet" text="Create your Passport to start building your record." action={<Link className="btn btn-blade" to="/">Back home</Link>} /></div>;
  if (q.loading) return <div className="page" style={{ paddingTop: 20 }}><Loading rows={4} /></div>;
  if (q.error && !q.data) return <div className="page" style={{ paddingTop: 20 }}><ErrorNote msg={q.error} retry={q.reload} /></div>;
  if (!q.data) return <div className="page"><Empty title="Passport not found" text="This player may have made their Passport private." action={<Link className="btn btn-ghost" to="/rankings">See rankings</Link>} /></div>;

  const d = q.data, p = d.player;
  const isMine = players.some((x) => x.id === p.id);
  const ac = acq.data ?? undefined;
  const friendship = (fr.data ?? []).find((f) => f.other.id === p.id);
  const listed = (sl.data ?? []).includes(p.id);
  const followers = (fcq.data ?? {})[`player:${p.id}`] ?? 0;
  const followingP = (flq.data ?? []).some((f) => f.kind === 'player' && f.id === p.id);
  const can1v1 = !isMine && mine && (role === 'player' || role === 'parent');
  const st = mine ? stakes(mine.rating1v1, p.rating1v1, mine.games) : null;
  const months = d.history.map((_, i) => String(i + 1));
  const sk = d.skills;

  return (
    <div className="page">
      <div className="grid lg-split" style={{ gap: 24, paddingTop: 20 }}>
        <Stagger>
          <Rise><div className="row between"><div className="mono kicker">{isMine ? (p.guardianId ? 'Your child’s Passport' : 'Your Passport') : 'Player Passport'}</div><span className="row" style={{ gap: 6 }}>{!p.isPublic && <span className="tag">Private</span>}{!isMine && <MoreMenu target={{ kind: 'player', id: p.id, label: `Player ${p.name}` }} ownerProfileId={p.profileId ?? p.guardianId} ownerName={p.name.split(' ')[0]} />}</span></div></Rise>
          <Rise><div style={{ marginTop: 14 }}><IdCard p={p} rating={p.rating1v1} ac={ac} editable={isMine} /></div></Rise>
          <Rise><div className="row" style={{ gap: 18, marginTop: 10 }}><span><strong className="tnum">{followers}</strong> <span className="muted">{followers === 1 ? 'follower' : 'followers'}</span></span><span><strong className="tnum">{p.games}</strong> <span className="muted">games</span></span></div></Rise>
          <Rise><div style={{ marginTop: 10 }}>{p.verifications.length ? <Verifications list={p.verifications} /> : <span className="muted" style={{ fontSize: '.82rem' }}>Not verified yet. Verification comes from an academy, school or TBR event.</span>}</div></Rise>
          {ac && <Rise><Link to={`/academies/${ac.id}`} className="card hover row between" style={{ marginTop: 12, padding: '10px 14px' }}><span className="row" style={{ gap: 10 }}><Avatar src={ac.photo} name={ac.name} size={34} /><span><strong>{ac.name}</strong><br /><span className="muted" style={{ fontSize: '.76rem' }}>{p.academyConfirmed ? 'Confirmed by the academy' : 'Waiting for the academy to confirm'}</span></span></span><ShieldCheck size={18} color={p.academyConfirmed ? '#39d98a' : '#6f6f78'} aria-hidden="true" /></Link></Rise>}
          <Rise>
            <div className="row wrap-row" style={{ marginTop: 16 }}>
              {can1v1 && <button className="btn btn-blade" onClick={async () => { try { await sendChallenge({ from: mine!.id, to: p.id, firstTo: 11 }); toast(`Challenge sent to ${p.name.split(' ')[0]}`); } catch (e) { toast((e as Error).message); } }}><span className="shine" /><Swords size={16} aria-hidden="true" />Challenge 1v1</button>}
              {can1v1 && !friendship && <button className="btn btn-ghost" onClick={async () => { try { await requestFriend(mine!.id, p.id); toast('Friend request sent'); } catch (e) { toast((e as Error).message); } }}><UserPlus size={16} aria-hidden="true" />Add friend</button>}
              {can1v1 && friendship?.status === 'pending' && !friendship.incoming && <button className="btn btn-ghost" disabled><UserCheck size={16} aria-hidden="true" />Request sent</button>}
              {can1v1 && friendship?.status === 'pending' && friendship.incoming && <button className="btn btn-chrome" onClick={async () => { await acceptFriend(p.id, mine!.id); toast('You are now friends'); }}><UserCheck size={16} aria-hidden="true" />Accept friend request</button>}
              {can1v1 && friendship?.status === 'accepted' && <button className="btn btn-ghost" onClick={async () => { await removeFriend(friendship.a, friendship.b); toast('Removed from your circle'); }}><UserCheck size={16} aria-hidden="true" />Friends</button>}
              {!isMine && (role === 'scout' || role === 'academy' || role === 'coach') && <button className={`btn ${listed ? 'btn-chrome' : 'btn-blade'}`} onClick={async () => { await setShortlist(userId!, p.id, !listed); toast(listed ? 'Removed from shortlist' : 'Added to shortlist'); }}>{listed ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}{listed ? 'Shortlisted' : 'Shortlist'}</button>}
              {!isMine && userId && <button className={`btn ${followingP ? 'btn-chrome' : 'btn-ghost'}`} aria-pressed={followingP} onClick={async () => { try { await setFollow(userId, { kind: 'player', id: p.id }, !followingP); toast(followingP ? 'Unfollowed' : `Following ${p.name.split(' ')[0]}`); } catch (e) { toast((e as Error).message); } }}>{followingP ? <UserCheck size={16} aria-hidden="true" /> : <UserPlus size={16} aria-hidden="true" />}{followingP ? 'Following' : 'Follow'}</button>}
              {!isMine && coach && <button className="btn btn-ghost" onClick={() => setEdit('eval')}>Evaluate</button>}
              {isMine && <button className="btn btn-ghost" onClick={() => setEdit('profile')}>Edit profile</button>}
              <button className="btn btn-ghost" onClick={async () => { const url = `${location.origin}/passport/${p.id}`; try { if (navigator.share) await navigator.share({ title: `${p.name} · TBR Passport`, url }); else { await navigator.clipboard.writeText(url); toast('Passport link copied'); } } catch { /* cancelled */ } }}><Share2 size={16} aria-hidden="true" />Share</button>
            </div>
          </Rise>
          {can1v1 && st && p.games >= 0 && <Rise><p className="muted" style={{ fontSize: '.8rem', marginTop: 10 }}>Win {st.win >= 0 ? '+' : ''}{st.win}, lose {st.loss} rating points against {p.name.split(' ')[0]}.</p></Rise>}
        </Stagger>

        <motion.div className="card" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <div className="row" style={{ gap: 20, alignItems: 'center' }}>
            <RatingRing rating={p.rating1v1} size={140} />
            <div className="col" style={{ gap: 12, flex: 1 }}>
              <div className="row between"><span className="muted">Record</span><strong className="tnum">{p.wins}–{p.games - p.wins}</strong></div>
              <div className="row between"><span className="muted">Win rate</span><strong className="tnum">{p.games ? `${Math.round((p.wins / p.games) * 100)}%` : '—'}</strong></div>
              <div className="row between"><span className="muted">Streak</span><strong className={d.streak > 0 ? 'win-c' : ''}>{d.streak > 0 ? `W${d.streak}` : '—'}</strong></div>
              <div><Provisional games={p.games} /></div>
            </div>
          </div>
          <div className="hr" />
          <div className="row between"><span className="mono muted">Rating history</span><TierTag rating={p.rating1v1} /></div>
          {d.history.length > 1 ? <div style={{ marginTop: 10 }}><Sparkline data={d.history} h={90} labels={months} showDots /></div> : <p className="muted" style={{ marginTop: 10, fontSize: '.88rem' }}>Your chart starts after your first confirmed 1v1.</p>}
          {d.kingOf.length > 0 && <div className="row wrap-row" style={{ marginTop: 14, gap: 6 }}>{d.kingOf.map((c) => <span key={c.id} className="tag gold"><Crown size={12} aria-hidden="true" />King · {c.name}</span>)}</div>}
        </motion.div>
      </div>

      <div className="section" style={{ overflowX: 'auto' }}>
        <Seg value={tab} onChange={setTab} label="Passport sections" options={[{ v: 'overview', l: 'Skills' }, { v: 'games', l: 'Games' }, { v: 'evals', l: 'Coach evals' }, { v: 'tests', l: 'Tests' }, { v: 'journey', l: 'Journey' }]} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} style={{ marginTop: 16 }}>
          {tab === 'overview' && (sk ? (
            <div className="grid md-g2" style={{ gap: 16 }}>
              <div className="card" style={{ display: 'grid', placeItems: 'center' }}><Radar skills={sk} size={280} /></div>
              <div className="card col" style={{ gap: 16 }}>
                {Object.entries(sk).map(([k, v]) => <SkillBar key={k} label={SKILL_LABELS[k as keyof typeof SKILL_LABELS]} value={v} />)}
                <p className="muted" style={{ fontSize: '.78rem' }}>Scores come from the latest coach evaluations. They are never self-reported.</p>
              </div>
            </div>
          ) : <Empty title="No skill scores yet" text="Skills are scored by coaches, not by the player. Book a session and ask the coach to evaluate." action={isMine ? <Link className="btn btn-blade" to="/coaches">Find a coach</Link> : undefined} />)}

          {tab === 'games' && (d.games.length ? (
            <div className="card">
              {d.games.map((g) => (
                <div key={g.id} className="list-row">
                  <div style={{ width: 46, textAlign: 'center' }}><div className={`display ${g.status !== 'confirmed' ? 'muted' : g.won ? 'win-c' : 'blade-c'}`} style={{ fontSize: '1.4rem' }}>{g.status === 'pending' ? '…' : g.status === 'disputed' ? '!' : g.won ? 'W' : 'L'}</div><div className="mono muted" style={{ fontSize: '.6rem' }}>{g.mode}</div></div>
                  <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>vs <Link to={`/passport/${g.opponentId}`}>{g.opponent}</Link></div><div className="muted ellipsis" style={{ fontSize: '.78rem' }}>{g.date} · {g.court} · {g.status === 'confirmed' ? 'Confirmed by both players' : g.status === 'pending' ? 'Waiting for confirmation' : 'Disputed'}</div></div>
                  <div style={{ textAlign: 'end' }}><div className="tnum" style={{ fontWeight: 700 }}>{g.score[0]}–{g.score[1]}</div>{g.status === 'confirmed' && <div className={`tnum ${g.delta >= 0 ? 'win-c' : 'blade-c'}`} style={{ fontSize: '.8rem' }}>{g.delta >= 0 ? '+' : ''}{g.delta}</div>}</div>
                </div>
              ))}
            </div>
          ) : <Empty title="No games yet" text={isMine ? 'Challenge someone to a 1v1. When both of you confirm the score, it lands here and moves your rating.' : 'No games on this Passport yet.'} action={isMine ? <Link className="btn btn-blade" to="/play">Find an opponent</Link> : undefined} />)}

          {tab === 'evals' && (d.evaluations.length ? (
            <div className="grid md-g2" style={{ gap: 12 }}>
              {d.evaluations.map((e) => (
                <div key={e.id} className="card notch">
                  <div className="row"><Avatar name={e.coach} size={40} /><div><div style={{ fontWeight: 600 }}>{e.coach}</div><div className="mono muted">{e.date}{e.coachVerified ? ' · Verified coach' : ''}</div></div></div>
                  {e.summary && <p className="serif" style={{ fontSize: '1.2rem', lineHeight: 1.35, margin: '14px 0' }}>“{e.summary}”</p>}
                  <div className="row wrap-row" style={{ gap: 6 }}>{e.focus.map((f) => <span key={f} className="tag blade">Focus · {f}</span>)}</div>
                </div>
              ))}
            </div>
          ) : <Empty title="No coach evaluations yet" text="A coach who has trained this player can add a scored evaluation." />)}

          {tab === 'tests' && (
            <>
              {isMine && <button className="btn btn-ghost" style={{ marginBottom: 12 }} onClick={() => setEdit('test')}>Log a test result</button>}
              {d.tests.length ? (
                <div className="grid md-g2" style={{ gap: 12 }}>
                  {d.tests.map((t, i) => (
                    <motion.div key={t.name} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                      <div className="row between"><span style={{ fontWeight: 600 }}>{t.name}</span>{t.selfReported && <span className="tag">Self-reported</span>}</div>
                      <div className="row between" style={{ alignItems: 'flex-end', marginTop: 10 }}>
                        <div className="display chrome-text" style={{ fontSize: '2.2rem' }}>{t.value}<span style={{ fontSize: '1rem' }}>{t.unit}</span></div>
                        <div style={{ textAlign: 'end' }}><div className="tnum" style={{ fontWeight: 700 }}>{t.best}{t.unit}</div><div className="mono muted">personal best</div></div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : <Empty title="No test results yet" text="Vertical jump, agility, sprint and shooting tests build your athletic profile over time." />}
            </>
          )}

          {tab === 'journey' && (
            <div className="card">
              {isMine && <div className="row wrap-row" style={{ marginBottom: 14 }}><button className="btn btn-ghost btn-sm" onClick={() => setEdit('academy')}>{ac ? 'Change academy' : 'Join an academy'}</button><button className="btn btn-ghost btn-sm" onClick={() => setEdit('move')}>Add a move</button></div>}
              <p className="muted" style={{ marginBottom: 16 }}>Moved academy, school or country? The record moves too. Nothing resets.</p>
              {d.moves.length || ac ? (
                <ol style={{ listStyle: 'none', padding: 0, position: 'relative' }}>
                  <div aria-hidden="true" style={{ position: 'absolute', left: 17, top: 8, bottom: 8, width: 2, background: 'linear-gradient(var(--blade), var(--rule))' }} />
                  {[...d.moves, ...(ac ? [{ from: '', to: ac.name, date: 'Now', kind: 'academy' as const }] : [])].map((m, i) => (
                    <motion.li key={i} className="row" style={{ gap: 14, padding: '10px 0', alignItems: 'flex-start' }} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }}>
                      <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--pitch-3)', border: '2px solid var(--blade)', display: 'grid', placeItems: 'center', flex: 'none', position: 'relative' }}>{m.kind === 'country' ? <Plane size={15} aria-hidden="true" /> : m.kind === 'school' ? <School size={15} aria-hidden="true" /> : <Globe size={15} aria-hidden="true" />}</span>
                      <div><div className="mono muted">{m.date}</div><div style={{ fontWeight: 600 }}>{m.from ? <>{m.from} <span className="blade-c">→</span> {m.to}</> : <>Currently at {m.to}</>}</div></div>
                    </motion.li>
                  ))}
                </ol>
              ) : <p className="muted">No moves recorded yet.</p>}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {isMine && <ProfileSheet open={edit === 'profile'} onClose={() => setEdit(null)} p={p} />}
      {isMine && <TestSheet open={edit === 'test'} onClose={() => setEdit(null)} p={p} uid={userId!} />}
      {isMine && <MoveSheet open={edit === 'move'} onClose={() => setEdit(null)} p={p} />}
      {isMine && <AcademySheet open={edit === 'academy'} onClose={() => setEdit(null)} p={p} />}
      {coach && !isMine && <EvalSheet open={edit === 'eval'} onClose={() => setEdit(null)} p={p} coachId={coach.id} />}
      <span hidden>{nav.length}{academies.length}</span>
    </div>
  );
}

function ProfileSheet({ open, onClose, p }: { open: boolean; onClose: () => void; p: Player }) {
  const toast = useApp((s) => s.toast);
  const [f, setF] = useState({ name: p.name, position: p.position ?? '', height: p.heightCm ? String(p.heightCm) : '', emirate: p.emirate ?? '', school: p.school ?? '', pub: p.isPublic });
  const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label="Edit profile">
      <h2 className="display h2" style={{ marginBottom: 14 }}>Edit profile</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); setErr(''); const h = f.height ? Number(f.height) : null; if (h !== null && (h < 100 || h > 240)) return setErr('Height should be 100–240 cm.'); try { await updatePlayer(p.id, { full_name: f.name.trim(), position: f.position || null, height_cm: h, emirate: f.emirate, school: f.school.trim() || null, public: f.pub }); toast('Profile saved'); onClose(); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Text id="pe-name" label="Name" value={f.name} set={(v) => setF({ ...f, name: v })} required />
        <div className="grid g2" style={{ gap: 12 }}><Pick id="pe-pos" label="Position" value={f.position} set={(v) => setF({ ...f, position: v })} options={[...POSITIONS]} placeholder="Not set" /><Text id="pe-h" label="Height (cm)" value={f.height} set={(v) => setF({ ...f, height: v })} inputMode="numeric" /></div>
        <Pick id="pe-em" label="Emirate" value={f.emirate} set={(v) => setF({ ...f, emirate: v })} options={emirates} />
        <Text id="pe-sch" label="School" value={f.school} set={(v) => setF({ ...f, school: v })} />
        <label className="row" style={{ gap: 10 }}><input type="checkbox" checked={f.pub} onChange={(e) => setF({ ...f, pub: e.target.checked })} style={{ width: 20, height: 20 }} /><span>Public Passport <span className="muted">(visible in rankings and to scouts)</span></span></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Save</button>
      </form>
    </Sheet>
  );
}

function TestSheet({ open, onClose, p, uid }: { open: boolean; onClose: () => void; p: Player; uid: string }) {
  const toast = useApp((s) => s.toast);
  const [name, setName] = useState(PRESET_TESTS[0].name); const [val, setVal] = useState(''); const [err, setErr] = useState('');
  const preset = PRESET_TESTS.find((t) => t.name === name)!;
  return (
    <Sheet open={open} onClose={onClose} label="Log a test">
      <h2 className="display h2" style={{ marginBottom: 14 }}>Log a test result</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); const v = Number(val); if (!isFinite(v) || val.trim() === '' || v < 0) return setErr('Enter a number.'); try { await saveTest({ playerId: p.id, uid, name, unit: preset.unit, value: v, lowerIsBetter: preset.lowerIsBetter, selfReported: true }); toast('Result saved'); setVal(''); onClose(); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Pick id="ts-n" label="Test" value={name} set={setName} options={PRESET_TESTS.map((t) => t.name)} />
        <Text id="ts-v" label={`Result${preset.unit ? ` (${preset.unit})` : ''}`} value={val} set={setVal} inputMode="decimal" required />
        <p className="muted" style={{ fontSize: '.8rem' }}>Results you enter are marked self-reported. A coach can record verified ones.</p>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Save result</button>
      </form>
    </Sheet>
  );
}

function MoveSheet({ open, onClose, p }: { open: boolean; onClose: () => void; p: Player }) {
  const toast = useApp((s) => s.toast);
  const [f, setF] = useState({ kind: 'academy', from: '', to: '', on: '' }); const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label="Add a move">
      <h2 className="display h2" style={{ marginBottom: 14 }}>Add a move</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!f.from.trim() || !f.to.trim()) return setErr('Fill in where from and where to.'); try { await addMove(p.id, { kind: f.kind as 'academy', from: f.from.trim(), to: f.to.trim(), on: f.on }); toast('Move added'); onClose(); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        <Pick id="mv-k" label="Type" value={f.kind} set={(v) => setF({ ...f, kind: v })} options={['academy', 'school', 'country']} />
        <Text id="mv-f" label="From" value={f.from} set={(v) => setF({ ...f, from: v })} required />
        <Text id="mv-t" label="To" value={f.to} set={(v) => setF({ ...f, to: v })} required />
        <Text id="mv-d" label="When" type="date" value={f.on} set={(v) => setF({ ...f, on: v })} />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Add</button>
      </form>
    </Sheet>
  );
}

function AcademySheet({ open, onClose, p }: { open: boolean; onClose: () => void; p: Player }) {
  const toast = useApp((s) => s.toast);
  const q = useQuery(open ? 'academies' : null, listAcademies);
  return (
    <Sheet open={open} onClose={onClose} label="Choose your academy">
      <h2 className="display h2" style={{ marginBottom: 6 }}>Where do you train?</h2>
      <p className="muted" style={{ marginBottom: 12, fontSize: '.88rem' }}>The academy confirms you, then you appear on its roster and your friends can see it.</p>
      {q.loading ? <Loading rows={2} /> : !(q.data ?? []).length ? <Empty title="No academies yet" text="Academies create their own page on TBR. Check back soon." /> : (
        <div className="col" style={{ gap: 8 }}>
          {(q.data ?? []).map((a) => <button key={a.id} className="card hover row between" style={{ textAlign: 'start', borderColor: a.id === p.academyId ? 'var(--blade)' : undefined }} onClick={async () => { await claimAcademy(p.id, a.id); toast(`Request sent to ${a.name}`); onClose(); }}><span><strong>{a.name}</strong><br /><span className="muted" style={{ fontSize: '.8rem' }}>{a.emirate}{a.area ? ` · ${a.area}` : ''}</span></span></button>)}
          {p.academyId && <button className="btn btn-ghost" onClick={async () => { await claimAcademy(p.id, null); toast('Left the academy'); onClose(); }}>I train independently</button>}
        </div>
      )}
    </Sheet>
  );
}

function EvalSheet({ open, onClose, p, coachId }: { open: boolean; onClose: () => void; p: Player; coachId: string }) {
  const toast = useApp((s) => s.toast);
  const [sc, setSc] = useState<Record<string, number>>({ scoring: 60, handles: 60, shooting: 60, defense: 60, athleticism: 60, iq: 60 });
  const [focus, setFocus] = useState(''); const [sum, setSum] = useState(''); const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} label="Evaluate player">
      <h2 className="display h2" style={{ marginBottom: 6 }}>Evaluate {p.name.split(' ')[0]}</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); try { await saveEvaluation({ playerId: p.id, coachId, scores: sc, focus: focus.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 3), summary: sum }); toast('Evaluation saved'); onClose(); } catch (x) { setErr(friendly((x as Error).message)); } }}>
        {Object.keys(sc).map((k) => (
          <Field key={k} id={`ev-${k}`} label={`${SKILL_LABELS[k as keyof typeof SKILL_LABELS]}: ${sc[k]}`}><input id={`ev-${k}`} type="range" min={20} max={99} value={sc[k]} onChange={(e) => setSc({ ...sc, [k]: Number(e.target.value) })} /></Field>
        ))}
        <Text id="ev-f" label="Focus areas (comma separated)" value={focus} set={setFocus} placeholder="Left hand, closeouts" />
        <Area id="ev-s" label="Summary" value={sum} set={setSum} maxLength={300} />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-blade btn-block" type="submit">Save evaluation</button>
      </form>
    </Sheet>
  );
}
