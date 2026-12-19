import { create } from 'zustand';
import { CHALLENGES, ME, NOTIFICATIONS, PLAYERS, SLOTS } from '../data/mock';
import type { Challenge, GameRecord, Notification, Role } from '../data/types';
import { FRIENDS_SEED, GROUPS, POSTS, TRIALS_SEED, type Campaign, type Group, type Post, type TrialRequest } from '../data/social';

type Toast = { id: number; text: string };
export type Registration = { id: string; playerId: string; club: string; submitted: string; status: 'pending' | 'approved' | 'flagged'; checks: { id: boolean; age: boolean; transfer: boolean; medical: boolean } };
export type Booking = { id: string; kind: 'coach' | 'court' | 'run' | 'event'; title: string; when: string; amount: number };

type State = {
  role: Role;
  setRole: (r: Role) => void;
  onboarded: boolean;
  finishOnboarding: (r: Role) => void;
  myRating: number;
  myHistory: number[];
  myLog: GameRecord[];
  recordGame: (g: GameRecord) => void;
  challenges: Challenge[];
  sendChallenge: (c: Omit<Challenge, 'id' | 'status'>) => void;
  respond: (id: string, accept: boolean) => void;
  joinedRuns: string[];
  joinRun: (id: string) => void;
  bookings: Booking[];
  book: (b: Omit<Booking, 'id'>) => void;
  bookedSlots: string[];
  shortlist: string[];
  toggleShortlist: (id: string) => void;
  registrations: Registration[];
  decide: (id: string, status: Registration['status']) => void;
  // community
  friends: string[];
  toggleFriend: (id: string) => void;
  following: string[];
  toggleFollow: (id: string) => void;
  liked: string[];
  toggleLike: (id: string) => void;
  posts: Post[];
  addPost: (p: Omit<Post, 'id' | 'likes' | 'ago' | 'sample'>) => string;
  boostPost: (c: Omit<Campaign, 'id' | 'spent' | 'started'>) => void;
  campaigns: Campaign[];
  trials: TrialRequest[];
  requestTrial: (academyId: string, session: string) => void;
  confirmTrial: (id: string) => void;
  groups: Group[];
  joinedGroups: string[];
  joinGroup: (id: string) => void;
  createGroup: (g: Omit<Group, 'id' | 'attendees' | 'sample' | 'mine'>) => string;
  pushNotification: (n: Omit<Notification, 'id' | 'ago' | 'unread'>) => void;
  notifications: Notification[];
  readAll: () => void;
  toasts: Toast[];
  toast: (text: string) => void;
};

const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } } };
const savedRole = (ls.get('tbr.role') as Role | null) ?? 'player';
const regs: Registration[] = PLAYERS.slice(8, 16).map((p, i) => ({
  id: `reg${i}`, playerId: p.id, club: ['Northside Hoops Academy', 'Capital Ballers', 'Corniche Skills Lab', 'Oasis Elite Basketball'][i % 4], submitted: `${i + 1}h ago`,
  status: 'pending', checks: { id: true, age: i % 5 !== 2, transfer: i % 3 !== 1, medical: i % 4 !== 3 },
}));

export const useApp = create<State>((set, get) => ({
  role: savedRole,
  setRole: (role) => { ls.set('tbr.role', role); set({ role }); },
  onboarded: ls.get('tbr.onboarded') === '1',
  finishOnboarding: (role) => { ls.set('tbr.onboarded', '1'); ls.set('tbr.role', role); set({ onboarded: true, role }); },
  myRating: ME.rating1v1,
  myHistory: ME.history,
  myLog: ME.log,
  recordGame: (g) => set((s) => {
    const r = s.myRating + g.delta;
    return { myRating: r, myHistory: [...s.myHistory.slice(1), r], myLog: [g, ...s.myLog] };
  }),
  challenges: CHALLENGES,
  sendChallenge: (c) => set((s) => ({ challenges: [{ ...c, id: `ch${Date.now()}`, status: 'pending' }, ...s.challenges] })),
  respond: (id, accept) => set((s) => ({ challenges: s.challenges.map((c) => (c.id === id ? { ...c, status: accept ? 'accepted' : 'declined' } : c)) })),
  joinedRuns: [],
  joinRun: (id) => set((s) => ({ joinedRuns: s.joinedRuns.includes(id) ? s.joinedRuns : [...s.joinedRuns, id] })),
  bookings: [],
  book: (b) => set((s) => ({ bookings: [{ ...b, id: `b${Date.now()}` }, ...s.bookings], bookedSlots: b.kind === 'court' ? [...s.bookedSlots, b.title] : s.bookedSlots })),
  bookedSlots: SLOTS.filter((x) => x.booked).map((x) => x.id),
  shortlist: [],
  toggleShortlist: (id) => set((s) => ({ shortlist: s.shortlist.includes(id) ? s.shortlist.filter((x) => x !== id) : [...s.shortlist, id] })),
  registrations: regs,
  decide: (id, status) => set((s) => ({ registrations: s.registrations.map((r) => (r.id === id ? { ...r, status } : r)) })),
  friends: FRIENDS_SEED,
  toggleFriend: (id) => set((s) => ({ friends: s.friends.includes(id) ? s.friends.filter((x) => x !== id) : [...s.friends, id] })),
  following: ['a1', 'co1', 'a2'],
  toggleFollow: (id) => set((s) => ({ following: s.following.includes(id) ? s.following.filter((x) => x !== id) : [...s.following, id] })),
  liked: [],
  toggleLike: (id) => set((s) => ({ liked: s.liked.includes(id) ? s.liked.filter((x) => x !== id) : [...s.liked, id] })),
  posts: POSTS,
  addPost: (p) => { const id = `my${Date.now()}`; set((s) => ({ posts: [{ ...p, id, likes: 0, ago: 'now', sample: true, mine: true }, ...s.posts] })); return id; },
  campaigns: [],
  boostPost: (c) => set((s) => ({
    campaigns: [{ ...c, id: `cp${Date.now()}`, spent: 0, started: 'Today' }, ...s.campaigns],
    posts: s.posts.map((p) => (p.id === c.postId ? { ...p, sponsored: c.audience } : p)),
  })),
  trials: TRIALS_SEED,
  requestTrial: (academyId, session) => set((s) => ({
    trials: [{ id: `tr${Date.now()}`, academyId, playerId: 'p0', session, status: 'pending', sent: 'just now' }, ...s.trials],
    following: s.following.includes(academyId) ? s.following : [...s.following, academyId],
  })),
  confirmTrial: (id) => set((s) => ({ trials: s.trials.map((t) => (t.id === id ? { ...t, status: 'confirmed' } : t)) })),
  groups: GROUPS,
  joinedGroups: [],
  joinGroup: (id) => set((s) => ({
    joinedGroups: s.joinedGroups.includes(id) ? s.joinedGroups : [...s.joinedGroups, id],
    groups: s.groups.map((g) => (g.id === id && !g.attendees.includes('p0') ? { ...g, attendees: [...g.attendees, 'p0'] } : g)),
  })),
  createGroup: (g) => { const id = `gm${Date.now()}`; set((s) => ({ groups: [{ ...g, id, attendees: [], mine: true, sample: true }, ...s.groups] })); return id; },
  pushNotification: (n) => set((s) => ({ notifications: [{ ...n, id: `n${Date.now()}`, ago: 'now', unread: true }, ...s.notifications] })),
  notifications: [
    { id: 'n6', kind: 'social', text: 'Three of your friends train at Capital Ballers. Free trial this week.', ago: '2h', unread: true, to: '/academies/a2' },
    ...NOTIFICATIONS,
  ],
  readAll: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, unread: false })) })),
  toasts: [],
  toast: (text) => {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts, { id, text }] }));
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3200);
  },
}));
