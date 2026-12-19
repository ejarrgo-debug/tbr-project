import { create } from 'zustand';
import { CHALLENGES, ME, NOTIFICATIONS, PLAYERS, SLOTS } from '../data/mock';
import type { Challenge, GameRecord, Notification, Role } from '../data/types';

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
  notifications: NOTIFICATIONS,
  readAll: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, unread: false })) })),
  toasts: [],
  toast: (text) => {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts, { id, text }] }));
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3200);
  },
}));
