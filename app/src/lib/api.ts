import { LOCALE } from '../i18n';
/**
 * All database access lives here. Every function throws an Error with a plain message,
 * and every write calls invalidate() so open screens refetch.
 */
import type {
  Academy, ActivityItem, Announcement, AppStats, Author, Booking, Campaign, Challenge, Coach, Court, CourtSlot, Emirate, Evaluation, GameRecord, Group, InboxItem, Move, Player, PlayerDetail,
  Post, Run, SkillTest, Skills, Targeting, TBREvent, TrialRequest,
} from '../data/types';
import { sb } from './supabase';
import { invalidate } from './query';

/* ---------------------------------- helpers ---------------------------------- */
const year = () => new Date().getFullYear();
export function friendly(msg: string): string {
  if (/row-level security|permission denied/i.test(msg)) return 'You don’t have permission to do that.';
  if (/duplicate key|already exists/i.test(msg)) return 'That already exists.';
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'Can’t reach the server. Check your connection.';
  return msg;
}
function unwrap<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(friendly(r.error.message));
  return r.data as T;
}
async function write<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const r = await p; if (r.error) throw new Error(friendly(r.error.message));
  invalidate(); return r.data as T;
}
export function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now'; if (s < 3600) return `${Math.floor(s / 60)}m`; if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`; return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
}
export const whenLabel = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
const mapPoint = (lat: number, lng: number) => ({ x: Math.max(6, Math.min(394, ((lng - 51.5) / 5) * 400)), y: Math.max(6, Math.min(294, ((26.1 - lat) / 3.5) * 300)) });
const clean = (s: string) => s.replace(/[,()%]/g, ' ').trim();

/* ---------------------------------- players ---------------------------------- */
export const PLAYER_COLS = 'id,profile_id,guardian_id,full_name,handle,birth_year,position,height_cm,emirate,nationality,academy_id,academy_confirmed,school,rating_1v1,rating_5v5,games,wins,verifications,public,created_at,photo_url';
type PRow = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const mapPlayer = (r: PRow): Player => ({
  id: r.id, profileId: r.profile_id ?? undefined, guardianId: r.guardian_id ?? undefined, name: r.full_name, handle: r.handle,
  age: year() - r.birth_year, born: r.birth_year, position: r.position ?? undefined, heightCm: r.height_cm ?? undefined,
  emirate: r.emirate ?? undefined, nationality: r.nationality ?? undefined, school: r.school ?? undefined, academyId: r.academy_id ?? undefined,
  academyConfirmed: !!r.academy_confirmed, rating1v1: r.rating_1v1, rating5v5: r.rating_5v5, games: r.games, wins: r.wins,
  verifications: r.verifications ?? [], isPublic: !!r.public, photo: r.photo_url ?? undefined,
});

export type PlayerFilter = { q?: string; emirate?: string; maxAge?: number; minAge?: number; minRating?: number; position?: string; academyId?: string; ids?: string[]; limit?: number; order?: 'rating' | 'new' };
export async function listPlayers(f: PlayerFilter = {}): Promise<Player[]> {
  let q = sb().from('players').select(PLAYER_COLS);
  if (f.ids) { if (!f.ids.length) return []; q = q.in('id', f.ids); }
  if (f.q && clean(f.q)) { const t = clean(f.q); q = q.or(`full_name.ilike.%${t}%,handle.ilike.%${t}%`); }
  if (f.emirate && f.emirate !== 'All') q = q.eq('emirate', f.emirate);
  if (f.position && f.position !== 'All') q = q.eq('position', f.position);
  if (f.academyId) q = q.eq('academy_id', f.academyId);
  if (f.maxAge !== undefined) q = q.gte('birth_year', year() - f.maxAge);
  if (f.minAge !== undefined) q = q.lte('birth_year', year() - f.minAge);
  if (f.minRating) q = q.gte('rating_1v1', f.minRating);
  q = f.order === 'new' ? q.order('created_at', { ascending: false }) : q.order('rating_1v1', { ascending: false }).order('games', { ascending: false });
  return unwrap(await q.limit(f.limit ?? 100)).map(mapPlayer);
}
export async function getPlayer(id: string): Promise<Player | null> {
  const r = unwrap(await sb().from('players').select(PLAYER_COLS).eq('id', id).maybeSingle());
  return r ? mapPlayer(r) : null;
}

const SKILL_KEYS: (keyof Skills)[] = ['scoring', 'handles', 'shooting', 'defense', 'athleticism', 'iq'];
export function skillsFrom(evals: Evaluation[]): Skills | undefined {
  if (!evals.length) return undefined;
  const out: Partial<Skills> = {};
  for (const e of evals) for (const k of SKILL_KEYS) if (out[k] === undefined && e.scores[k] !== undefined) out[k] = e.scores[k];
  const vals = SKILL_KEYS.map((k) => out[k]);
  if (vals.every((v) => v === undefined)) return undefined;
  const avg = Math.round(vals.filter((v): v is number => v !== undefined).reduce((a, b) => a + b, 0) / vals.filter((v) => v !== undefined).length);
  return Object.fromEntries(SKILL_KEYS.map((k) => [k, out[k] ?? avg])) as Skills;
}

function mapGame(r: PRow, pid: string): GameRecord {
  const home = r.home_player === pid;
  const mine = home ? r.home_score : r.away_score, theirs = home ? r.away_score : r.home_score;
  const opp = home ? r.away : r.home;
  return {
    id: r.id, at: r.played_at, date: dayLabel(r.played_at), mode: r.mode, opponent: opp?.full_name ?? 'Player', opponentId: home ? r.away_player : r.home_player,
    court: r.court?.name ?? 'Unlisted court', courtId: r.court_id ?? undefined, score: [mine, theirs], won: mine > theirs,
    delta: (home ? r.home_delta : r.away_delta) ?? 0, status: r.status, verifiedBy: r.verified_by ?? 'Both players',
  };
}
const GAME_SEL = 'id,mode,played_at,home_player,away_player,home_score,away_score,home_delta,away_delta,home_confirmed,away_confirmed,status,verified_by,court_id,court:courts(name),home:players!home_player(full_name),away:players!away_player(full_name)';

export async function getPlayerDetail(id: string): Promise<PlayerDetail | null> {
  const [p, games, evals, tests, moves, kings] = await Promise.all([
    getPlayer(id),
    sb().from('games').select(GAME_SEL).or(`home_player.eq.${id},away_player.eq.${id}`).order('played_at', { ascending: false }).limit(80),
    sb().from('evaluations').select('id,scores,focus,summary,created_at,coach:coaches(name,verified)').eq('player_id', id).order('created_at', { ascending: false }).limit(20),
    sb().from('skill_tests').select('id,name,unit,value,lower_is_better,self_reported,recorded_at').eq('player_id', id).order('recorded_at', { ascending: false }).limit(200),
    sb().from('player_moves').select('from_name,to_name,kind,moved_on').eq('player_id', id).order('moved_on', { ascending: true }),
    sb().from('courts').select('*').eq('king_player_id', id),
  ]);
  if (!p) return null;
  const gl = unwrap(games).map((r: PRow) => mapGame(r, id));
  const confirmed = gl.filter((g) => g.status === 'confirmed');
  // rating history: walk backwards from today's rating through confirmed 1v1 deltas
  const oneVone = confirmed.filter((g) => g.mode === '1v1');
  const hist: number[] = [p.rating1v1];
  let r = p.rating1v1;
  for (const g of oneVone) { r -= g.delta; hist.unshift(r); }
  let streak = 0;
  for (const g of confirmed) { if (g.won) streak++; else break; }
  const evaluations: Evaluation[] = unwrap(evals).map((e: PRow) => ({ id: e.id, coach: e.coach?.name ?? 'Coach', coachVerified: !!e.coach?.verified, date: dayLabel(e.created_at), summary: e.summary ?? '', scores: e.scores ?? {}, focus: e.focus ?? [] }));
  const byName = new Map<string, PRow[]>();
  for (const t of unwrap(tests)) byName.set(t.name, [...(byName.get(t.name) ?? []), t]);
  const testList: SkillTest[] = [...byName.values()].map((rows) => {
    const lower = !!rows[0].lower_is_better; const vals = rows.map((x) => Number(x.value));
    return { id: rows[0].id, name: rows[0].name, unit: rows[0].unit ?? '', value: Number(rows[0].value), best: lower ? Math.min(...vals) : Math.max(...vals), lowerIsBetter: lower, selfReported: !!rows[0].self_reported, date: dayLabel(rows[0].recorded_at) };
  });
  const mv: Move[] = unwrap(moves).map((m: PRow) => ({ from: m.from_name ?? '', to: m.to_name ?? '', kind: m.kind, date: m.moved_on ? new Date(m.moved_on).toLocaleDateString(LOCALE, { month: 'short', year: 'numeric' }) : '' }));
  return { player: p, games: gl, history: hist, evaluations, tests: testList, moves: mv, skills: skillsFrom(evaluations), kingOf: unwrap(kings).map(mapCourt), streak };
}

export function newHandle(name: string) {
  const base = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'hooper';
  return `@${base}${Math.floor(100 + Math.random() * 900)}`;
}
export type NewPlayer = { fullName: string; birthDate: string; position: string; heightCm?: number; emirate: string; nationality: string; school?: string; guardian?: boolean; userId: string };
export async function createPlayer(n: NewPlayer): Promise<string> {
  for (let i = 0; i < 4; i++) {
    const r = await sb().from('players').insert({
      full_name: n.fullName.trim(), handle: newHandle(n.fullName), birth_date: n.birthDate, position: n.position || null, height_cm: n.heightCm ?? null,
      emirate: n.emirate, nationality: n.nationality || null, school: n.school?.trim() || null,
      profile_id: n.guardian ? null : n.userId, guardian_id: n.guardian ? n.userId : null,
      public: !n.guardian, // children's Passports start private; a parent can switch it on
    }).select('id').single();
    if (!r.error) { invalidate(); return r.data.id; }
    if (!/duplicate key.*handle/i.test(r.error.message)) throw new Error(friendly(r.error.message));
  }
  throw new Error('Could not create a unique handle. Try again.');
}
export async function updatePlayer(id: string, patch: { full_name?: string; position?: string | null; height_cm?: number | null; emirate?: string; nationality?: string; school?: string | null; public?: boolean; academy_id?: string | null }) {
  await write(sb().from('players').update(patch).eq('id', id));
}
export async function addMove(playerId: string, m: { kind: 'academy' | 'school' | 'country'; from: string; to: string; on: string }) {
  await write(sb().from('player_moves').insert({ player_id: playerId, kind: m.kind, from_name: m.from, to_name: m.to, moved_on: m.on || null }));
}

/* ---------------------------------- friends & follows ---------------------------------- */
export type Friendship = { a: string; b: string; status: 'pending' | 'accepted'; other: Player; incoming: boolean };
export async function listFriendships(myIds: string[]): Promise<Friendship[]> {
  if (!myIds.length) return [];
  const rows = unwrap(await sb().from('friendships').select(`a,b,status,pa:players!a(${PLAYER_COLS}),pb:players!b(${PLAYER_COLS})`).or(`a.in.(${myIds.join(',')}),b.in.(${myIds.join(',')})`));
  return rows.map((r: PRow) => {
    const incoming = myIds.includes(r.b) && !myIds.includes(r.a);
    const other = mapPlayer(myIds.includes(r.a) ? r.pb : r.pa);
    return { a: r.a, b: r.b, status: r.status, other, incoming };
  });
}
export const requestFriend = (from: string, to: string) => write(sb().from('friendships').insert({ a: from, b: to }));
export const acceptFriend = (a: string, b: string) => write(sb().from('friendships').update({ status: 'accepted' }).eq('a', a).eq('b', b));
export const removeFriend = (a: string, b: string) => write(sb().from('friendships').delete().eq('a', a).eq('b', b));

export type Follow = { kind: 'academy' | 'coach' | 'player'; id: string };
// Only follows that are accepted (a player follow starts as a request). Works before and after the follow-requests update.
export async function listFollows(): Promise<Follow[]> {
  const uid = (await sb().auth.getSession()).data.session?.user.id;
  let r = await sb().from('follows').select('target_kind,target_id,status').eq('follower_id', uid ?? '');
  if (r.error && /status/.test(r.error.message)) r = await sb().from('follows').select('target_kind,target_id').eq('follower_id', uid ?? '') as typeof r;
  return unwrap(r).filter((x: PRow) => !x.status || x.status === 'accepted').map((x: PRow) => ({ kind: x.target_kind, id: x.target_id }));
}
export type FollowFace = { playerId?: string; name: string; photo?: string; handle?: string };
export type FollowState = { mine: 'none' | 'pending' | 'accepted'; theyFollowMe: boolean; followers: number; following: number };
export async function followState(pid: string): Promise<FollowState | null> {
  const r = await sb().rpc('follow_state', { pid });
  return r.error ? null : (r.data as FollowState);
}
export type FollowLists = { followers: (FollowFace & { at: string; followerId: string })[]; following: { kind: Follow['kind']; id: string; name: string; photo?: string }[] };
export async function followLists(pid: string): Promise<FollowLists> {
  const r = await sb().rpc('follow_lists', { pid });
  if (r.error) throw new Error(friendly(r.error.message));
  const d = r.data as { followers: PRow[]; following: PRow[] };
  return {
    followers: d.followers.map((x) => ({ followerId: x.followerId, playerId: x.playerId ?? undefined, name: x.name, photo: x.photo ?? undefined, handle: x.handle ?? undefined, at: x.at })),
    following: d.following.map((x) => ({ kind: x.kind, id: x.id, name: x.name ?? 'TBR', photo: x.photo ?? undefined })),
  };
}
export type FollowActivity = {
  requests: { followerId: string; playerId: string; forName: string; from: FollowFace; at: string }[];
  accepted: { playerId: string; name: string; photo?: string; at: string }[];
  newFollowers: { followerId: string; playerId?: string; name: string; photo?: string; at: string }[];
};
export async function myFollowActivity(): Promise<FollowActivity> {
  const r = await sb().rpc('my_follow_activity');
  if (r.error) return { requests: [], accepted: [], newFollowers: [] }; // not set up yet
  const d = r.data as { requests: PRow[]; accepted: PRow[]; newFollowers: PRow[] };
  const face = (f: PRow): FollowFace => ({ playerId: f?.playerId ?? undefined, name: f?.name ?? 'TBR member', photo: f?.photo ?? undefined, handle: f?.handle ?? undefined });
  return {
    requests: d.requests.map((x) => ({ followerId: x.followerId, playerId: x.playerId, forName: x.forName, from: face(x.from), at: x.at })),
    accepted: d.accepted.map((x) => ({ playerId: x.playerId, name: x.name, photo: x.photo ?? undefined, at: x.at })),
    newFollowers: d.newFollowers.map((x) => ({ followerId: x.followerId, playerId: x.playerId ?? undefined, name: x.name, photo: x.photo ?? undefined, at: x.at })),
  };
}
export const acceptFollow = (followerId: string, playerId: string) =>
  write(sb().from('follows').update({ status: 'accepted' }).eq('follower_id', followerId).eq('target_kind', 'player').eq('target_id', playerId));
export const removeFollower = (followerId: string, playerId: string) =>
  write(sb().from('follows').delete().eq('follower_id', followerId).eq('target_kind', 'player').eq('target_id', playerId));
export async function setFollow(uid: string, f: Follow, on: boolean) {
  if (on) await write(sb().from('follows').insert({ follower_id: uid, target_kind: f.kind, target_id: f.id }));
  else await write(sb().from('follows').delete().eq('follower_id', uid).eq('target_kind', f.kind).eq('target_id', f.id));
}
export async function followCounts(): Promise<Record<string, number>> {
  const rows = unwrap(await sb().from('follow_counts').select('target_kind,target_id,n'));
  return Object.fromEntries(rows.map((r: PRow) => [`${r.target_kind}:${r.target_id}`, r.n]));
}

/* ---------------------------------- courts & runs ---------------------------------- */
export function mapCourt(r: PRow): Court {
  return { id: r.id, name: r.name, area: r.area ?? '', emirate: r.emirate, lat: r.lat, lng: r.lng, ...mapPoint(r.lat, r.lng), indoor: !!r.indoor, surface: r.surface ?? '', kingId: r.king_player_id ?? undefined, kingName: r.king?.full_name, defenses: r.king_defenses ?? 0, createdBy: r.created_by ?? undefined };
}
export async function listCourts(): Promise<Court[]> { return unwrap(await sb().from('courts').select('*,king:players!king_player_id(full_name)').order('name')).map(mapCourt); }
export async function addCourt(c: { name: string; area: string; emirate: string; lat: number; lng: number; indoor: boolean; surface: string }) {
  return (await write(sb().from('courts').insert({ ...c, name: c.name.trim(), area: c.area.trim() }).select('id').single())) as { id: string };
}
export async function deleteCourt(id: string) { await write(sb().from('courts').delete().eq('id', id)); }

export function mapRun(r: PRow): Run {
  const mins = Math.round((new Date(r.starts_at).getTime() - Date.now()) / 60000);
  const players: string[] = (r.run_players ?? []).map((x: PRow) => x.player_id);
  return { id: r.id, courtId: r.court_id, hostId: r.host_id, host: r.host?.full_name ?? 'Host', startsAt: r.starts_at, when: whenLabel(r.starts_at), startsInMin: mins, format: r.format ?? '5v5', level: r.level ?? 'Open', spots: r.spots ?? 10, filled: players.length, players, minRating: r.min_rating ?? undefined, fee: r.fee_aed ?? undefined };
}
export async function listRuns(): Promise<Run[]> {
  const since = new Date(Date.now() - 2 * 3600e3).toISOString();
  return unwrap(await sb().from('runs').select('id,court_id,host_id,starts_at,format,level,spots,min_rating,fee_aed,host:players!host_id(full_name),run_players(player_id)').gte('starts_at', since).order('starts_at')).map(mapRun);
}
export async function hostRun(r: { courtId: string; hostId: string; startsAt: string; format: string; level: string; spots: number; fee?: number; minRating?: number }) {
  const run = (await write(sb().from('runs').insert({ court_id: r.courtId, host_id: r.hostId, starts_at: r.startsAt, format: r.format, level: r.level, spots: r.spots, fee_aed: r.fee || null, min_rating: r.minRating || null }).select('id').single())) as { id: string };
  await sb().from('run_players').insert({ run_id: run.id, player_id: r.hostId });
  invalidate(); return run.id;
}
export const joinRun = (runId: string, playerId: string) => write(sb().from('run_players').insert({ run_id: runId, player_id: playerId }));
export const leaveRun = (runId: string, playerId: string) => write(sb().from('run_players').delete().eq('run_id', runId).eq('player_id', playerId));
export const cancelRun = (runId: string) => write(sb().from('runs').delete().eq('id', runId));

/* ---------------------------------- challenges & games ---------------------------------- */
const CH_SEL = `id,from_player,to_player,court_id,scheduled_at,first_to,message,status,created_at,from:players!from_player(${PLAYER_COLS}),to:players!to_player(${PLAYER_COLS})`;
const mapChallenge = (r: PRow): Challenge => ({ id: r.id, from: mapPlayer(r.from), to: mapPlayer(r.to), courtId: r.court_id ?? undefined, when: r.scheduled_at ? whenLabel(r.scheduled_at) : 'Any time', status: r.status, firstTo: r.first_to ?? 11, message: r.message ?? undefined });
export async function listChallenges(myIds: string[]): Promise<Challenge[]> {
  if (!myIds.length) return [];
  const ids = myIds.join(',');
  return unwrap(await sb().from('challenges').select(CH_SEL).or(`from_player.in.(${ids}),to_player.in.(${ids})`).order('created_at', { ascending: false }).limit(50)).map(mapChallenge);
}
export async function getChallenge(id: string): Promise<Challenge | null> {
  const r = unwrap(await sb().from('challenges').select(CH_SEL).eq('id', id).maybeSingle()); return r ? mapChallenge(r) : null;
}
export const sendChallenge = (c: { from: string; to: string; courtId?: string; scheduledAt?: string; firstTo: number; message?: string }) =>
  write(sb().from('challenges').insert({ from_player: c.from, to_player: c.to, court_id: c.courtId || null, scheduled_at: c.scheduledAt || null, first_to: c.firstTo, message: c.message?.trim() || null }));
export const respondChallenge = (id: string, accept: boolean) => write(sb().from('challenges').update({ status: accept ? 'accepted' : 'declined' }).eq('id', id));
export const cancelChallenge = (id: string) => write(sb().from('challenges').delete().eq('id', id));

export type PendingGame = { id: string; mode: string; court: string; homeId: string; awayId: string; home: string; away: string; homeScore: number; awayScore: number; needsMe: boolean; myPlayerId: string; at: string };
export async function listPendingGames(myIds: string[]): Promise<PendingGame[]> {
  if (!myIds.length) return [];
  const ids = myIds.join(',');
  const rows = unwrap(await sb().from('games').select(GAME_SEL).eq('status', 'pending').or(`home_player.in.(${ids}),away_player.in.(${ids})`).order('played_at', { ascending: false }));
  return rows.map((r: PRow) => {
    const homeMine = myIds.includes(r.home_player);
    const needsMe = homeMine ? !r.home_confirmed : !r.away_confirmed;
    return { id: r.id, mode: r.mode, court: r.court?.name ?? 'Unlisted court', homeId: r.home_player, awayId: r.away_player, home: r.home?.full_name ?? '', away: r.away?.full_name ?? '', homeScore: r.home_score, awayScore: r.away_score, needsMe, myPlayerId: homeMine ? r.home_player : r.away_player, at: r.played_at };
  });
}
export async function submitGame(g: { challengeId?: string; courtId?: string; mode: '1v1' | '5v5'; home: string; away: string; homeScore: number; awayScore: number }): Promise<string> {
  const r = await sb().rpc('submit_game', { p_challenge: g.challengeId ?? null, p_court: g.courtId ?? null, p_mode: g.mode, p_home: g.home, p_away: g.away, p_home_score: g.homeScore, p_away_score: g.awayScore });
  if (r.error) throw new Error(friendly(r.error.message)); invalidate(); return r.data as string;
}
export async function confirmGame(id: string, accept: boolean): Promise<{ status: string; home_delta?: number; away_delta?: number }> {
  const r = await sb().rpc('confirm_game', { p_game: id, p_accept: accept });
  if (r.error) throw new Error(friendly(r.error.message)); invalidate(); return r.data;
}
export async function getGame(id: string, perspective: string): Promise<GameRecord | null> {
  const r = unwrap(await sb().from('games').select(GAME_SEL).eq('id', id).maybeSingle()); return r ? mapGame(r, perspective) : null;
}

/* ---------------------------------- coaches, bookings, groups ---------------------------------- */
export const mapCoach = (r: PRow): Coach => ({ id: r.id, profileId: r.profile_id, name: r.name ?? 'Coach', photo: r.photo_url ?? undefined, specialty: r.specialties ?? [], emirate: r.emirate ?? undefined, rate: r.rate_aed ?? 0, years: r.years ?? undefined, verified: !!r.verified, certs: r.certs ?? [], bio: r.bio ?? '', languages: r.languages ?? [], headline: r.headline ?? undefined });
export async function listCoaches(): Promise<Coach[]> { return unwrap(await sb().from('coaches').select('*').order('verified', { ascending: false }).order('name')).map(mapCoach); }
export async function getCoach(id: string): Promise<Coach | null> { const r = unwrap(await sb().from('coaches').select('*').eq('id', id).maybeSingle()); return r ? mapCoach(r) : null; }
export type CoachInput = { name: string; emirate: string; specialties: string[]; rate: number; years?: number; languages: string[]; certs: string[]; bio: string; headline?: string };
export async function saveCoach(uid: string, existingId: string | undefined, c: CoachInput): Promise<string> {
  const row = { name: c.name.trim(), emirate: c.emirate, specialties: c.specialties, rate_aed: c.rate, years: c.years ?? null, languages: c.languages, certs: c.certs, bio: c.bio.trim(), headline: c.headline?.trim() || null };
  if (existingId) { await write(sb().from('coaches').update(row).eq('id', existingId)); return existingId; }
  return ((await write(sb().from('coaches').insert({ ...row, profile_id: uid }).select('id').single())) as { id: string }).id;
}

const mapBooking = (r: PRow): Booking => ({ id: r.id, kind: r.kind, coachId: r.coach_id ?? undefined, coachName: r.coach?.name, slotId: r.court_slot_id ?? undefined, playerId: r.player_id ?? undefined, playerName: r.player?.full_name, buyerId: r.buyer_id, startsAt: r.starts_at ?? undefined, label: r.label ?? '', note: r.note ?? '', status: r.status, amount: r.amount_aed ?? 0, createdAt: r.created_at });
export async function listBookings(): Promise<Booking[]> {
  return unwrap(await sb().from('bookings').select('id,kind,coach_id,court_slot_id,player_id,buyer_id,starts_at,label,note,status,amount_aed,created_at,coach:coaches(name),player:players(full_name)').order('created_at', { ascending: false }).limit(100)).map(mapBooking);
}
export const requestSession = (b: { uid: string; coachId: string; playerId: string; startsAt: string; note: string; label: string; amount: number }) =>
  write(sb().from('bookings').insert({ kind: 'coach', buyer_id: b.uid, coach_id: b.coachId, player_id: b.playerId, starts_at: b.startsAt, note: b.note.trim() || null, label: b.label, amount_aed: b.amount, status: 'requested' }));
export const requestCourtSlot = (b: { uid: string; slotId: string; playerId?: string; label: string; amount: number; startsAt: string; note: string }) =>
  write(sb().from('bookings').insert({ kind: 'court', buyer_id: b.uid, court_slot_id: b.slotId, player_id: b.playerId ?? null, label: b.label, amount_aed: b.amount, starts_at: b.startsAt, note: b.note.trim() || null, status: 'requested' }));
export const setBookingStatus = (id: string, status: 'confirmed' | 'declined' | 'completed') => write(sb().from('bookings').update({ status }).eq('id', id));

const GROUP_SEL = 'id,coach_id,title,kind,court_id,when_label,starts_at,price_aed,spots,level,blurb,coach:coaches(name,verified),group_members(player_id)';
const mapGroup = (r: PRow): Group => ({ id: r.id, coachId: r.coach_id, coachName: r.coach?.name ?? 'Coach', coachVerified: !!r.coach?.verified, title: r.title, kind: r.kind, courtId: r.court_id ?? undefined, whenLabel: r.when_label ?? whenLabel(r.starts_at), price: r.price_aed ?? 0, spots: r.spots, level: r.level ?? 'All levels', blurb: r.blurb ?? '', members: (r.group_members ?? []).map((m: PRow) => m.player_id) });
export async function listGroups(): Promise<Group[]> { return unwrap(await sb().from('coach_groups').select(GROUP_SEL).order('created_at', { ascending: false }).limit(100)).map(mapGroup); }
export const createGroup = (g: { coachId: string; title: string; kind: string; courtId?: string; whenLabel: string; price: number; spots: number; level: string; blurb: string }) =>
  write(sb().from('coach_groups').insert({ coach_id: g.coachId, title: g.title.trim(), kind: g.kind, court_id: g.courtId || null, when_label: g.whenLabel.trim(), price_aed: g.price, spots: g.spots, level: g.level, blurb: g.blurb.trim() }));
export const joinGroup = (gid: string, pid: string) => write(sb().from('group_members').insert({ group_id: gid, player_id: pid }));
export const leaveGroup = (gid: string, pid: string) => write(sb().from('group_members').delete().eq('group_id', gid).eq('player_id', pid));
export const deleteGroup = (gid: string) => write(sb().from('coach_groups').delete().eq('id', gid));

export type EvalInput = { playerId: string; coachId: string; scores: Partial<Skills>; focus: string[]; summary: string };
export const saveEvaluation = (e: EvalInput) => write(sb().from('evaluations').insert({ player_id: e.playerId, coach_id: e.coachId, scores: e.scores, focus: e.focus, summary: e.summary.trim() || null }));
export const saveTest = (t: { playerId: string; uid: string; name: string; unit: string; value: number; lowerIsBetter: boolean; selfReported: boolean }) =>
  write(sb().from('skill_tests').insert({ player_id: t.playerId, recorded_by: t.uid, name: t.name, unit: t.unit, value: t.value, lower_is_better: t.lowerIsBetter, self_reported: t.selfReported }));

/* ---------------------------------- academies ---------------------------------- */
export const mapAcademy = (r: PRow): Academy => ({ id: r.id, ownerId: r.owner_id, name: r.name, photo: r.photo_url ?? undefined, emirate: r.emirate, area: r.area ?? '', tagline: r.tagline ?? '', vibes: r.vibes ?? [], schedule: r.schedule ?? [], trialPrice: r.trial_price_aed ?? 0, trialNote: r.trial_note ?? '', facilities: r.facilities ?? [], ageGroups: r.age_groups ?? [], founded: r.founded ?? undefined, monthlyFee: r.monthly_fee_aed ?? undefined, licensed: !!r.licensed, hue: r.hue ?? 350 });
export async function listAcademies(): Promise<Academy[]> { return unwrap(await sb().from('academies').select('*').order('name')).map(mapAcademy); }
export async function getAcademy(id: string): Promise<Academy | null> { const r = unwrap(await sb().from('academies').select('*').eq('id', id).maybeSingle()); return r ? mapAcademy(r) : null; }
export type AcademyInput = Omit<Academy, 'id' | 'ownerId' | 'licensed'>;
export async function saveAcademy(uid: string, existingId: string | undefined, a: AcademyInput): Promise<string> {
  const row = { name: a.name.trim(), emirate: a.emirate, area: a.area.trim(), tagline: a.tagline.trim(), vibes: a.vibes, schedule: a.schedule, trial_price_aed: a.trialPrice, trial_note: a.trialNote.trim(), facilities: a.facilities, age_groups: a.ageGroups, founded: a.founded ?? null, monthly_fee_aed: a.monthlyFee ?? null, hue: a.hue };
  if (existingId) { await write(sb().from('academies').update(row).eq('id', existingId)); return existingId; }
  return ((await write(sb().from('academies').insert({ ...row, owner_id: uid }).select('id').single())) as { id: string }).id;
}
export async function academyMembers(academyId: string): Promise<Player[]> { return listPlayers({ academyId, limit: 300 }); }
export async function memberCounts(): Promise<Record<string, number>> {
  const rows = unwrap(await sb().from('players').select('academy_id').not('academy_id', 'is', null));
  const out: Record<string, number> = {}; for (const r of rows as PRow[]) out[r.academy_id] = (out[r.academy_id] ?? 0) + 1; return out;
}
export const decideMember = async (playerId: string, accept: boolean) => { const r = await sb().rpc('decide_member', { p_player: playerId, p_accept: accept }); if (r.error) throw new Error(friendly(r.error.message)); invalidate(); };
export const claimAcademy = (playerId: string, academyId: string | null) => updatePlayer(playerId, { academy_id: academyId });

const mapTrial = (r: PRow): TrialRequest => ({ id: r.id, academyId: r.academy_id, academyName: r.academy?.name, player: mapPlayer(r.player), session: r.session_label, status: r.status, createdAt: r.created_at });
export async function listTrials(): Promise<TrialRequest[]> {
  return unwrap(await sb().from('trial_requests').select(`id,academy_id,session_label,status,created_at,academy:academies(name),player:players(${PLAYER_COLS})`).order('created_at', { ascending: false }).limit(100)).map(mapTrial);
}
export const requestTrial = (academyId: string, playerId: string, session: string) => write(sb().from('trial_requests').insert({ academy_id: academyId, player_id: playerId, session_label: session }));
export const answerTrial = (id: string, status: 'confirmed' | 'declined') => write(sb().from('trial_requests').update({ status }).eq('id', id));

export async function listAttendance(academyId: string, date: string): Promise<Record<string, boolean>> {
  const rows = unwrap(await sb().from('attendance').select('player_id,present').eq('academy_id', academyId).eq('session_date', date));
  return Object.fromEntries((rows as PRow[]).map((r) => [r.player_id, r.present]));
}
export const markAttendance = (academyId: string, playerId: string, date: string, present: boolean) => write(sb().from('attendance').upsert({ academy_id: academyId, player_id: playerId, session_date: date, present }));

export async function listSlots(): Promise<CourtSlot[]> {
  const rows = unwrap(await sb().from('court_slots').select('id,academy_id,venue,starts_at,duration_h,price_aed,booked').gte('starts_at', new Date().toISOString()).order('starts_at').limit(200));
  return (rows as PRow[]).map((r) => ({ id: r.id, academyId: r.academy_id, venue: r.venue ?? '', startsAt: r.starts_at, durationH: Number(r.duration_h ?? 1), price: r.price_aed ?? 0, booked: !!r.booked }));
}
export const addSlot = (s: { academyId: string; venue: string; startsAt: string; durationH: number; price: number }) => write(sb().from('court_slots').insert({ academy_id: s.academyId, venue: s.venue.trim(), starts_at: s.startsAt, duration_h: s.durationH, price_aed: s.price }));
export const deleteSlot = (id: string) => write(sb().from('court_slots').delete().eq('id', id));
export const setSlotBooked = (id: string, booked: boolean) => write(sb().from('court_slots').update({ booked }).eq('id', id));

/* ---------------------------------- posts, likes, ads ---------------------------------- */
const POST_SEL = 'id,author_id,author_kind,academy_id,coach_id,player_id,kind,title,caption,video_path,video_url,cta_label,cta_to,created_at,academy:academies(id,name,emirate,licensed,photo_url),coach:coaches(id,name,verified,emirate,photo_url),player:players(id,full_name,photo_url,handle,rating_1v1)';
function mapPost(r: PRow, uid: string | undefined, likes: Record<string, number>, mine: Set<string>, campaignId?: string): Post {
  const by: Author = r.author_kind === 'academy' && r.academy
    ? { kind: 'academy', id: r.academy.id, name: r.academy.name, sub: `${r.academy.emirate} academy`, to: `/academies/${r.academy.id}`, verified: !!r.academy.licensed, photo: r.academy.photo_url ?? undefined }
    : r.author_kind === 'coach' && r.coach
      ? { kind: 'coach', id: r.coach.id, name: r.coach.name, sub: 'Coach', to: `/coaches/${r.coach.id}`, verified: !!r.coach.verified, photo: r.coach.photo_url ?? undefined }
      : { kind: 'player', id: r.player?.id ?? '', name: r.player?.full_name ?? 'Player', sub: r.player ? `${r.player.rating_1v1} · ${r.player.handle}` : '', to: `/passport/${r.player?.id ?? ''}`, verified: false, photo: r.player?.photo_url ?? undefined };
  const videoUrl = r.video_path ? sb().storage.from('clips').getPublicUrl(r.video_path).data.publicUrl : undefined;
  return { id: r.id, authorId: r.author_id, by, kind: r.kind, title: r.title, caption: r.caption ?? '', videoUrl, linkUrl: r.video_url ?? undefined, cta: r.cta_label && r.cta_to ? { label: r.cta_label, to: r.cta_to } : undefined, createdAt: r.created_at, ago: ago(r.created_at), likes: likes[r.id] ?? 0, liked: mine.has(r.id), campaignId, mine: r.author_id === uid };
}
async function decorate(rows: PRow[], uid: string | undefined, campaigns: Record<string, string> = {}): Promise<Post[]> {
  const ids = rows.map((r) => r.id);
  let likes: Record<string, number> = {}; const mine = new Set<string>();
  if (ids.length) {
    const [lc, my] = await Promise.all([sb().from('like_counts').select('post_id,n').in('post_id', ids), uid ? sb().from('post_likes').select('post_id').in('post_id', ids) : Promise.resolve({ data: [] as PRow[], error: null })]);
    likes = Object.fromEntries(unwrap(lc).map((r: PRow) => [r.post_id, r.n]));
    for (const r of (my.data ?? []) as PRow[]) mine.add(r.post_id);
  }
  return rows.map((r) => mapPost(r, uid, likes, mine, campaigns[r.id]));
}
export async function listPosts(uid: string | undefined, filter: { authorKind?: string; academyId?: string; coachId?: string; limit?: number } = {}): Promise<Post[]> {
  let q = sb().from('posts').select(POST_SEL).order('created_at', { ascending: false }).limit(filter.limit ?? 40);
  if (filter.authorKind) q = q.eq('author_kind', filter.authorKind);
  if (filter.academyId) q = q.eq('academy_id', filter.academyId);
  if (filter.coachId) q = q.eq('coach_id', filter.coachId);
  const [rows, blocked] = await Promise.all([q, uid ? blockedIds() : Promise.resolve([] as string[])]);
  return decorate(unwrap(rows).filter((r: PRow) => !blocked.includes(r.author_id)), uid);
}
export async function listAds(uid: string | undefined): Promise<Post[]> {
  if (!uid) return [];
  const r = await sb().rpc('scene_ads');
  if (r.error || !r.data?.length) return [];
  const map: Record<string, string> = Object.fromEntries((r.data as PRow[]).map((x) => [x.post_id, x.campaign_id]));
  const rows = unwrap(await sb().from('posts').select(POST_SEL).in('id', Object.keys(map)));
  return decorate(rows, uid, map);
}
export const logImpression = (campaignId: string) => { void sb().rpc('log_impression', { p_campaign: campaignId }); };
export async function createPost(p: { uid: string; authorKind: 'academy' | 'coach' | 'player'; academyId?: string; coachId?: string; playerId?: string; kind: string; title: string; caption: string; file?: File; link?: string; cta?: { label: string; to: string } }): Promise<string> {
  let video_path: string | null = null;
  if (p.file) {
    if (p.file.size > 25 * 1024 * 1024) throw new Error('Video is over 25 MB. Keep it to about 30 seconds, or paste a YouTube or Instagram link instead.');
    const ext = (p.file.name.split('.').pop() ?? 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '');
    video_path = `${p.uid}/${Date.now()}.${ext || 'mp4'}`;
    const up = await sb().storage.from('clips').upload(video_path, p.file, { contentType: p.file.type || 'video/mp4', upsert: false });
    if (up.error) throw new Error(friendly(up.error.message));
  }
  const row = (await write(sb().from('posts').insert({
    author_id: p.uid, author_kind: p.authorKind, academy_id: p.academyId ?? null, coach_id: p.coachId ?? null, player_id: p.playerId ?? null,
    kind: p.kind, title: p.title.trim(), caption: p.caption.trim() || null, video_path, video_url: p.link?.trim() || null, cta_label: p.cta?.label ?? null, cta_to: p.cta?.to ?? null,
  }).select('id').single())) as { id: string };
  return row.id;
}
export async function deletePost(id: string, videoUrl?: string) {
  await write(sb().from('posts').delete().eq('id', id));
  if (videoUrl) { const m = videoUrl.split('/clips/')[1]; if (m) void sb().storage.from('clips').remove([decodeURIComponent(m)]); }
}
export async function setLike(uid: string, postId: string, on: boolean) {
  if (on) await write(sb().from('post_likes').insert({ post_id: postId, profile_id: uid }));
  else await write(sb().from('post_likes').delete().eq('post_id', postId).eq('profile_id', uid));
}

export async function listCampaigns(): Promise<Campaign[]> {
  const rows = unwrap(await sb().from('campaigns').select('id,post_id,emirate,max_age,min_rating,budget_per_day_aed,days,status,created_at,post:posts(title),ad_impressions(count)').order('created_at', { ascending: false }));
  return (rows as PRow[]).map((r) => ({ id: r.id, postId: r.post_id, postTitle: r.post?.title ?? '', audience: { emirate: r.emirate, maxAge: r.max_age, minRating: r.min_rating } as Targeting, budgetPerDay: r.budget_per_day_aed, days: r.days, reach: r.ad_impressions?.[0]?.count ?? 0, createdAt: r.created_at, status: r.status }));
}
export const createCampaign = (c: { uid: string; postId: string; audience: Targeting; budgetPerDay: number; days: number }) =>
  write(sb().from('campaigns').insert({ post_id: c.postId, owner_id: c.uid, emirate: c.audience.emirate, max_age: c.audience.maxAge, min_rating: c.audience.minRating, budget_per_day_aed: c.budgetPerDay, days: c.days, status: 'live' }));
export const endCampaign = (id: string) => write(sb().from('campaigns').update({ status: 'ended' }).eq('id', id));
export async function audienceSize(t: Targeting): Promise<number> { const r = await sb().rpc('audience_size', { p_emirate: t.emirate, p_max_age: t.maxAge, p_min_rating: t.minRating }); if (r.error) throw new Error(friendly(r.error.message)); return r.data as number; }

/* ---------------------------------- events & scouting ---------------------------------- */
const mapEvent = (r: PRow): TBREvent => ({ id: r.id, name: r.name, kind: r.kind ?? 'Open', startsOn: r.starts_on, emirate: r.emirate ?? undefined, minRating: r.min_rating ?? 0, spots: r.spots ?? 16, entrants: (r.event_entries ?? []).length, players: (r.event_entries ?? []).map((e: PRow) => e.player_id), ageGroup: r.age_group ?? 'Open', status: r.status ?? 'open', sanctioned: !!r.sanctioned, organizerName: r.organizer_name ?? 'Organizer', description: r.description ?? '', prize: r.prize ?? '', organizerId: r.organizer_id ?? undefined });
export async function listEvents(): Promise<TBREvent[]> { return unwrap(await sb().from('events').select('*,event_entries(player_id)').order('starts_on')).map(mapEvent); }
export async function getEvent(id: string): Promise<TBREvent | null> { const r = unwrap(await sb().from('events').select('*,event_entries(player_id)').eq('id', id).maybeSingle()); return r ? mapEvent(r) : null; }
export const createEvent = (e: { name: string; kind: string; startsOn: string; emirate: string; minRating: number; spots: number; ageGroup: string; organizerName: string; description: string; prize: string }) =>
  write(sb().from('events').insert({ name: e.name.trim(), kind: e.kind, starts_on: e.startsOn, emirate: e.emirate, min_rating: e.minRating, spots: e.spots, age_group: e.ageGroup, status: 'open', organizer_name: e.organizerName, description: e.description.trim() || null, prize: e.prize.trim() || null }));
export const enterEvent = (eventId: string, playerId: string) => write(sb().from('event_entries').insert({ event_id: eventId, player_id: playerId }));
export const leaveEvent = (eventId: string, playerId: string) => write(sb().from('event_entries').delete().eq('event_id', eventId).eq('player_id', playerId));
export const deleteEvent = (id: string) => write(sb().from('events').delete().eq('id', id));

export async function listShortlist(): Promise<string[]> { return unwrap(await sb().from('shortlists').select('player_id')).map((r: PRow) => r.player_id); }
export async function setShortlist(uid: string, playerId: string, on: boolean) {
  if (on) await write(sb().from('shortlists').insert({ scout_id: uid, player_id: playerId }));
  else await write(sb().from('shortlists').delete().eq('scout_id', uid).eq('player_id', playerId));
}

/* ---------------------------------- profile ---------------------------------- */
export async function updateProfile(uid: string, patch: { display_name?: string; roles?: string[]; onboarded?: boolean; organization?: string }) {
  await write(sb().from('profiles').update(patch).eq('id', uid));
}

/* ---------------------------------- inbox (derived, no extra tables) ---------------------------------- */
export async function loadInbox(uid: string, myPlayerIds: string[], academyIds: string[], coachId?: string): Promise<InboxItem[]> {
  const items: InboxItem[] = [];
  const [challenges, games, friends, trials, bookings, members] = await Promise.all([
    listChallenges(myPlayerIds), listPendingGames(myPlayerIds), listFriendships(myPlayerIds),
    academyIds.length ? listTrials() : Promise.resolve([] as TrialRequest[]),
    coachId ? listBookings() : Promise.resolve([] as Booking[]),
    academyIds.length ? unwrap(await sb().from('players').select(PLAYER_COLS).in('academy_id', academyIds).eq('academy_confirmed', false)) : Promise.resolve([] as PRow[]),
  ]);
  for (const c of challenges) if (c.status === 'pending' && myPlayerIds.includes(c.to.id)) items.push({ id: `c${c.id}`, kind: 'challenge', text: `${c.from.name} challenged ${c.to.name.split(' ')[0]} to a 1v1`, to: '/play', at: '' });
  for (const c of challenges) if (c.status === 'accepted' && myPlayerIds.includes(c.from.id)) items.push({ id: `a${c.id}`, kind: 'challenge', text: `${c.to.name} accepted your challenge. Play it!`, to: `/match/${c.id}`, at: '' });
  for (const g of games) if (g.needsMe) items.push({ id: `g${g.id}`, kind: 'result', text: `Confirm the result: ${g.home} ${g.homeScore}–${g.awayScore} ${g.away}`, to: '/play', at: g.at });
  for (const f of friends) if (f.status === 'pending' && f.incoming) items.push({ id: `f${f.a}${f.b}`, kind: 'friend', text: `${f.other.name} wants to be friends`, to: '/play', at: '' });
  for (const t of trials) if (t.status === 'pending' && academyIds.includes(t.academyId)) items.push({ id: `t${t.id}`, kind: 'trial', text: `${t.player.name} requested a trial: ${t.session}`, to: '/academy', at: t.createdAt });
  for (const t of trials) if (t.status === 'confirmed' && myPlayerIds.includes(t.player.id)) items.push({ id: `tc${t.id}`, kind: 'trial', text: `${t.academyName} confirmed your trial: ${t.session}`, to: `/academies/${t.academyId}`, at: t.createdAt });
  for (const b of bookings) if (b.status === 'requested' && b.coachId === coachId) items.push({ id: `b${b.id}`, kind: 'booking', text: `${b.playerName ?? 'A player'} requested a session: ${b.label}`, to: '/coach-hq', at: b.createdAt });
  for (const b of bookings) if (b.buyerId === uid && (b.status === 'confirmed' || b.status === 'declined') && b.kind === 'coach') items.push({ id: `bs${b.id}`, kind: 'booking', text: `${b.coachName ?? 'Coach'} ${b.status} your session: ${b.label}`, to: '/coaches', at: b.createdAt });
  for (const m of members as PRow[]) items.push({ id: `m${m.id}`, kind: 'member', text: `${m.full_name} says they train at your academy`, to: '/academy', at: m.created_at });
  return items;
}
export type { Emirate };

/* ---------- Profile photos ---------- */
/* Shrinks the picked image on the phone to a 512px square JPEG (about 50 KB), uploads it,
   and saves its address on the player, coach or academy. */
async function squareJpeg(file: File, size = 512): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('That file is not a photo we can read. Try a JPG or PNG.')); i.src = url; });
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    c.getContext('2d')!.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error('Could not process the photo.'))), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}

export async function setPhoto(userId: string, target: { kind: 'player' | 'coach' | 'academy'; id: string }, file: File | null): Promise<string | null> {
  const table = target.kind === 'player' ? 'players' : target.kind === 'coach' ? 'coaches' : 'academies';
  let photo_url: string | null = null;
  if (file) {
    if (!file.type.startsWith('image/')) throw new Error('Pick a photo (JPG or PNG).');
    const blob = await squareJpeg(file);
    const path = `${userId}/${target.kind}-${target.id}-${Date.now()}.jpg`;
    const up = await sb().storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (up.error) throw new Error(friendly(up.error.message));
    photo_url = sb().storage.from('avatars').getPublicUrl(path).data.publicUrl;
  }
  unwrap(await sb().from(table).update({ photo_url }).eq('id', target.id).select('id'));
  return photo_url;
}

/* ---------- Official announcements (Trial by Rim) ---------- */
const mapAnn = (r: PRow): Announcement => ({ id: r.id, kind: r.kind, title: r.title, body: r.body ?? '', linkUrl: r.link_url ?? undefined, linkLabel: r.link_label ?? undefined, audience: r.audience, emirate: r.emirate ?? undefined, pinned: !!r.pinned, expiresAt: r.expires_at ?? undefined, createdAt: r.created_at });
export async function listAnnouncements(limit = 30): Promise<Announcement[]> {
  const now = new Date().toISOString();
  const { data, error } = await sb().from('announcements').select('*').or(`expires_at.is.null,expires_at.gt.${now}`).order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(limit);
  if (error) { if (/announcements/.test(error.message)) return []; throw new Error(friendly(error.message)); } // table not set up yet
  return (data ?? []).map(mapAnn);
}
export function annFor(list: Announcement[], role: string, emirate?: string) {
  return list.filter((a) => (a.audience === 'all' || a.audience === role) && (!a.emirate || !emirate || a.emirate === emirate));
}
export type AnnInput = { kind: string; title: string; body: string; link_url?: string | null; link_label?: string | null; audience: string; emirate?: string | null; pinned: boolean; expires_at?: string | null };
export async function createAnnouncement(a: AnnInput) { await write(sb().from('announcements').insert(a)); }
export async function updateAnnouncement(id: string, patch: Partial<AnnInput>) { await write(sb().from('announcements').update(patch).eq('id', id)); }
export async function deleteAnnouncement(id: string) { await write(sb().from('announcements').delete().eq('id', id)); }
export async function isAppAdmin(): Promise<boolean> { const { data, error } = await sb().rpc('is_app_admin'); return !error && data === true; }
export async function appStats(): Promise<AppStats | null> { const { data, error } = await sb().rpc('app_stats'); if (error) throw new Error(friendly(error.message)); return (data as AppStats) ?? null; }

/* ---------- New in the community (last 3 days) ---------- */
export async function listActivity(uid: string, myPlayerIds: string[]): Promise<ActivityItem[]> {
  const since = new Date(Date.now() - 3 * 864e5).toISOString();
  const safe = async (q: PromiseLike<{ data: unknown; error: { message: string } | null }>) => { const r = await q; return r.error ? [] : ((r.data ?? []) as PRow[]); };
  const [runs, events, groups, posts] = await Promise.all([
    safe(sb().from('runs').select('id,created_at,starts_at,format,host_id,court:courts(name),host:players!host_id(full_name)').gt('created_at', since).order('created_at', { ascending: false }).limit(10)),
    safe(sb().from('events').select('id,created_at,name,kind,starts_on,emirate,organizer_id,organizer_name').gt('created_at', since).order('created_at', { ascending: false }).limit(10)),
    safe(sb().from('coach_groups').select('id,created_at,title,kind,coach:coaches(name,profile_id)').gt('created_at', since).order('created_at', { ascending: false }).limit(10)),
    safe(sb().from('posts').select('id,created_at,title,author_id,author_kind,academy:academies(name),coach:coaches(name)').in('author_kind', ['academy', 'coach']).gt('created_at', since).order('created_at', { ascending: false }).limit(10)),
  ]);
  const out: ActivityItem[] = [];
  for (const r of runs) if (!myPlayerIds.includes(r.host_id)) out.push({ id: `r${r.id}`, kind: 'run', text: `New ${r.format ?? ''} run at ${r.court?.name ?? 'a court'}`.replace('  ', ' '), sub: `${r.host?.full_name ?? 'A player'} · ${r.starts_at ? new Date(r.starts_at).toLocaleString(LOCALE, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''}`, to: '/runs', at: r.created_at });
  for (const e of events) if (e.organizer_id !== uid) out.push({ id: `e${e.id}`, kind: 'event', text: `New event: ${e.name}`, sub: [e.organizer_name, e.emirate].filter(Boolean).join(' · '), to: `/events/${e.id}`, at: e.created_at });
  for (const g of groups) if (g.coach?.profile_id !== uid) out.push({ id: `g${g.id}`, kind: 'group', text: `New group: ${g.title}`, sub: g.coach?.name ?? 'Coach', to: '/groups', at: g.created_at });
  for (const p of posts) if (p.author_id !== uid) out.push({ id: `p${p.id}`, kind: 'post', text: p.title, sub: p.academy?.name ?? p.coach?.name ?? '', to: '/scene', at: p.created_at });
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
}

/* ---------- Owner dashboard ---------- */
export type Overview = {
  generated_at: string;
  totals: Record<string, number>;
  new_users: { today: number; d7: number; d30: number };
  active: { today: number; d7: number; d30: number; opens_today: number };
  by_day: { day: string; signups: number; active: number }[];
  roles: Record<string, number>;
  emirates: Record<string, number>;
  pages: { path: string; views: number }[];
  recent_users: { name: string; email: string | null; roles: string[]; onboarded: boolean; created_at: string; last_seen: string | null; opens: number }[];
  top_players: { id: string; name: string; rating: number; emirate: string | null; position: string | null; games: number }[];
  feed: { kind: string; text: string; at: string }[];
};
export async function adminOverview(): Promise<Overview | null> {
  const { data, error } = await sb().rpc('admin_overview');
  if (error) { if (/admin_overview/.test(error.message)) throw new Error('Run the owner dashboard SQL in Supabase first.'); throw new Error(friendly(error.message)); }
  return (data as Overview) ?? null;
}
/* Counts an app open for today (one row per person per day) and which sections get used. Never blocks the app. */
export function touchSeen() { void sb().rpc('touch_seen').then(() => {}, () => {}); }
export function trackPage(path: string) {
  const clean = ('/' + path.split('/').filter(Boolean).filter((s) => !/[0-9a-f]{8}-|^\d+$/.test(s)).join('/')).toLowerCase().slice(0, 40);
  void sb().rpc('track_page', { p: clean }).then(() => {}, () => {});
}
export type AdminUserRow = { id: string; name: string; email: string | null; roles: string[]; onboarded: boolean; organization: string | null; created_at: string; last_sign_in_at: string | null; last_seen: string | null; opens: number; days_active: number; photo: string | null; emirate: string | null; posts: number; is_owner: boolean };
export type AdminUserDetail = {
  id: string; name: string; email: string | null; roles: string[]; onboarded: boolean; organization: string | null; created_at: string; last_sign_in_at: string | null; email_confirmed_at: string | null; is_owner: boolean;
  opens: number; days_active: number; last_seen: string | null; courts_added: number; events_created: number;
  players: { id: string; name: string; handle: string; birth_date: string; age: number; position: string | null; height_cm: number | null; emirate: string | null; nationality: string | null; school: string | null; photo: string | null; rating: number; games: number; academy: string | null; academy_confirmed: boolean; public: boolean; is_child: boolean; created_at: string }[];
  coach: { id: string; name: string | null; headline: string | null; emirate: string | null; rate_aed: number | null; years: number | null; specialties: string[] | null; verified: boolean; photo: string | null; bio: string | null; bookings: number; groups: number } | null;
  academies: { id: string; name: string; emirate: string; area: string | null; licensed: boolean; photo: string | null; players: number; trials: number }[];
  posts: { id: string; kind: string; title: string; caption: string | null; video_path: string | null; video_url: string | null; created_at: string; video?: string }[];
};
export async function adminUsers(q = ''): Promise<AdminUserRow[]> {
  const { data, error } = await sb().rpc('admin_users', { q: q.trim(), lim: 500 });
  if (error) throw new Error(/admin_users/.test(error.message) ? 'Run the owner dashboard SQL in Supabase first.' : friendly(error.message));
  return (data as AdminUserRow[]) ?? [];
}
export async function adminUser(id: string): Promise<AdminUserDetail | null> {
  const { data, error } = await sb().rpc('admin_user', { uid: id });
  if (error) throw new Error(friendly(error.message));
  const d = data as AdminUserDetail | null;
  if (d) d.posts = d.posts.map((p) => ({ ...p, video: p.video_path ? sb().storage.from('clips').getPublicUrl(p.video_path).data.publicUrl : undefined }));
  return d;
}

/* ---------- Safety: report, block, support, delete account ---------- */
export type ReportReason = 'spam' | 'abuse' | 'sexual' | 'violence' | 'hate' | 'minor_safety' | 'fake' | 'other';
export type ReportTarget = { kind: 'post' | 'player' | 'coach' | 'academy' | 'run' | 'event' | 'group' | 'court' | 'user'; id: string; label: string };
export async function reportContent(t: ReportTarget, reason: ReportReason, details: string, uid: string) {
  await write(sb().from('reports').insert({ reporter_id: uid, target_kind: t.kind, target_id: t.id, target_label: t.label.slice(0, 120), reason, details: details.trim().slice(0, 500) || null }));
}
let blockCache: { at: number; ids: string[] } | null = null;
export async function blockedIds(): Promise<string[]> {
  if (blockCache && Date.now() - blockCache.at < 30000) return blockCache.ids;
  const r = await sb().from('blocks').select('blocked_id');
  const ids = r.error ? [] : (r.data ?? []).map((x: PRow) => x.blocked_id as string);
  blockCache = { at: Date.now(), ids }; return ids;
}
export async function listBlocked(): Promise<{ id: string; name: string }[]> {
  const r = await sb().from('blocks').select('blocked_id, who:profiles!blocks_blocked_id_fkey(display_name)');
  if (r.error) return [];
  return (r.data ?? []).map((x: PRow) => ({ id: x.blocked_id, name: x.who?.display_name ?? 'Someone' }));
}
export async function setBlock(uid: string, blockedProfile: string, on: boolean) {
  if (on) await write(sb().from('blocks').upsert({ blocker_id: uid, blocked_id: blockedProfile }));
  else await write(sb().from('blocks').delete().eq('blocker_id', uid).eq('blocked_id', blockedProfile));
  blockCache = null; invalidate();
}
export async function sendSupport(r: { kind: 'help' | 'delete_account' | 'privacy' | 'other'; name: string; email: string; message: string }) {
  await write(sb().from('support_requests').insert({ kind: r.kind, name: r.name.trim() || null, email: r.email.trim(), message: r.message.trim() }));
}
export async function deleteMyAccount(uid: string) {
  for (const bucket of ['avatars', 'clips']) {
    try {
      const l = await sb().storage.from(bucket).list(uid, { limit: 1000 });
      const files = (l.data ?? []).map((f) => `${uid}/${f.name}`);
      if (files.length) await sb().storage.from(bucket).remove(files);
    } catch { /* files are best effort */ }
  }
  const r = await sb().rpc('delete_my_account');
  if (r.error) throw new Error(friendly(r.error.message));
  await sb().auth.signOut({ scope: 'local' }); // the account is gone, so only clear this device
}
export type InboxReport = { id: string; target_kind: string; target_id: string; target_label: string | null; reason: ReportReason; details: string | null; status: 'open' | 'closed'; created_at: string; reporter: string | null };
export type InboxSupport = { id: string; kind: string; name: string | null; email: string; message: string; status: 'open' | 'closed'; created_at: string };
export async function adminInbox(): Promise<{ reports: InboxReport[]; support: InboxSupport[] } | null> {
  const r = await sb().rpc('admin_inbox'); if (r.error) throw new Error(friendly(r.error.message)); return r.data;
}
export async function closeInbox(table: 'reports' | 'support_requests', id: string, status: 'open' | 'closed' = 'closed') {
  await write(sb().from(table).update({ status }).eq('id', id)); invalidate('inbox');
}
export async function adminRemovePost(id: string) { await write(sb().from('posts').delete().eq('id', id)); invalidate(); }

/* ---------- Find players: suggestions with a reason ---------- */
export type Suggestion = { player: Player; reason: string };
export async function suggestPlayers(lim = 24, myIds: string[] = [], myEmirate?: string): Promise<Suggestion[]> {
  const r = await sb().rpc('suggest_players', { lim });
  if (!r.error && Array.isArray(r.data)) {
    const rows = r.data as { id: string; reason: string }[];
    if (!rows.length) return [];
    const ps = await listPlayers({ ids: rows.map((x) => x.id), limit: rows.length });
    const by = new Map(ps.map((p) => [p.id, p]));
    return rows.filter((x) => by.has(x.id)).map((x) => ({ player: by.get(x.id)!, reason: x.reason }));
  }
  // Older database without the suggestions function: same emirate first, then top rated
  const near = myEmirate ? await listPlayers({ emirate: myEmirate, limit: lim + 6 }) : [];
  const top = await listPlayers({ limit: lim + 6 });
  const seen = new Set(myIds);
  const out: Suggestion[] = [];
  for (const p of [...near, ...top]) { if (seen.has(p.id)) continue; seen.add(p.id); out.push({ player: p, reason: near.includes(p) ? `In ${p.emirate}` : 'Top rated' }); }
  return out.slice(0, lim);
}

/** Every player I follow or asked to follow, with the request state (one call for whole lists). */
export async function myFollowMap(uid: string): Promise<Record<string, 'pending' | 'accepted'>> {
  let r = await sb().from('follows').select('target_id,status').eq('follower_id', uid).eq('target_kind', 'player');
  if (r.error) r = await sb().from('follows').select('target_id').eq('follower_id', uid).eq('target_kind', 'player') as typeof r;
  const out: Record<string, 'pending' | 'accepted'> = {};
  for (const x of (unwrap(r) as { target_id: string; status?: string }[])) out[x.target_id] = x.status === 'pending' ? 'pending' : 'accepted';
  return out;
}
