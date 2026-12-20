import { create } from 'zustand';
import type { Academy, Coach, Player, Role } from '../data/types';
import { mapAcademy, mapCoach, PLAYER_COLS, mapPlayer, touchSeen } from './api';
import { resetCache } from './query';
import { supabase } from './supabase';

type Profile = { displayName: string; roles: Role[]; onboarded: boolean; organization?: string };
type Status = 'loading' | 'out' | 'in' | 'error';

type MeState = {
  status: Status;
  error?: string;
  userId?: string;
  email?: string;
  profile?: Profile;
  players: Player[];          // players I am (own passport) or manage (children)
  coach?: Coach;
  academies: Academy[];       // academies I own
  isAdmin: boolean;           // app owner (Trial by Rim)
  role: Role;
  activePlayerId?: string;    // for parents: which child
  activeAcademyId?: string;
  setRole: (r: Role) => void;
  setActivePlayer: (id: string) => void;
  setActiveAcademy: (id: string) => void;
  reload: () => Promise<void>;
};

const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* blocked */ } } };

export const useMe = create<MeState>((set) => ({
  status: 'loading', players: [], academies: [], role: 'player', isAdmin: false,
  setRole: (role) => { ls.set('tbr.role', role); set({ role }); },
  setActivePlayer: (id) => { ls.set('tbr.child', id); set({ activePlayerId: id }); },
  setActiveAcademy: (id) => { ls.set('tbr.academy', id); set({ activeAcademyId: id }); },
  reload: async () => {
    if (!supabase) { set({ status: 'error', error: 'The database is not connected.' }); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { set({ status: 'out', userId: undefined, profile: undefined, players: [], coach: undefined, academies: [], isAdmin: false }); return; }
    const uid = session.user.id;
    try {
      const [prof, own, coach, acad, admin] = await Promise.all([
        supabase.from('profiles').select('display_name,roles,onboarded,organization').eq('id', uid).maybeSingle(),
        supabase.from('players').select(PLAYER_COLS).or(`profile_id.eq.${uid},guardian_id.eq.${uid}`).order('created_at'),
        supabase.from('coaches').select('*').eq('profile_id', uid).maybeSingle(),
        supabase.from('academies').select('*').eq('owner_id', uid).order('created_at'),
        supabase.rpc('is_app_admin'),
      ]);
      if (prof.error) throw prof.error; if (own.error) throw own.error; if (coach.error) throw coach.error; if (acad.error) throw acad.error;
      let p = prof.data;
      if (!p) { // trigger missed (e.g. account created before the trigger existed): create it
        const ins = await supabase.from('profiles').insert({ id: uid, display_name: (session.user.user_metadata?.full_name as string) || session.user.email?.split('@')[0] || 'Player' }).select('display_name,roles,onboarded,organization').single();
        if (ins.error) throw ins.error; p = ins.data;
      }
      const players = (own.data ?? []).map(mapPlayer);
      const academies = (acad.data ?? []).map(mapAcademy);
      const roles = ((p.roles ?? []) as Role[]);
      const saved = ls.get('tbr.role') as Role | null;
      const role = saved && roles.includes(saved) ? saved : roles[0] ?? 'player';
      const child = ls.get('tbr.child');
      const ac = ls.get('tbr.academy');
      if (useMe.getState().userId !== uid) touchSeen();
      set({
        status: 'in', error: undefined, userId: uid, email: session.user.email ?? undefined,
        profile: { displayName: p.display_name, roles, onboarded: !!p.onboarded, organization: p.organization ?? undefined },
        players, coach: coach.data ? mapCoach(coach.data) : undefined, academies, role, isAdmin: !admin.error && admin.data === true,
        activePlayerId: players.find((x) => x.id === child)?.id ?? players.find((x) => x.guardianId === uid)?.id ?? players[0]?.id,
        activeAcademyId: academies.find((x) => x.id === ac)?.id ?? academies[0]?.id,
      });
    } catch (e) {
      set({ status: 'error', error: (e as { message?: string }).message ?? 'Could not load your account.' });
    }
  },
}));

/** The player the current role is "acting as": my own Passport, or the selected child for a parent. */
export function useMyPlayer(): Player | undefined {
  const { players, role, activePlayerId, userId } = useMe();
  if (role === 'parent') return players.find((p) => p.id === activePlayerId && p.guardianId === userId) ?? players.find((p) => p.guardianId === userId);
  return players.find((p) => p.profileId === userId);
}
export const myActiveAcademy = (s: MeState) => s.academies.find((a) => a.id === s.activeAcademyId) ?? s.academies[0];

let started = false;
export function startAuth() {
  if (started || !supabase) { if (!supabase) useMe.setState({ status: 'error', error: 'The database is not connected.' }); return; }
  started = true;
  void useMe.getState().reload();
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') { resetCache(); useMe.setState({ status: 'out', userId: undefined, profile: undefined, players: [], coach: undefined, academies: [] }); }
    else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') setTimeout(() => void useMe.getState().reload(), 0);
  });
}
