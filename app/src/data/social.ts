/**
 * COMMUNITY LAYER — friends, academy profiles, the Scene feed, ads, coach groups, trial requests.
 * DEMO DATA, like mock.ts: every post, clip, group and ad here is fictional and flagged `sample`.
 * Swap for Supabase tables (posts, follows, friendships, groups, trial_requests, campaigns) when live.
 */
import { ACADEMIES, COACHES, ME, PLAYERS, academy, coach, player } from './mock';
import type { Emirate } from './types';

/* ---------------- Friends: pin a believable circle around the demo player ---------------- */
const FRIEND_PLAN: Record<string, string> = { p3: 'a2', p5: 'a2', p9: 'a3', p12: 'a1', p14: 'a1', p17: 'a4', p21: 'a2', p25: 'a5' };
for (const [pid, aid] of Object.entries(FRIEND_PLAN)) {
  const p = PLAYERS.find((x) => x.id === pid)!;
  const a = ACADEMIES.find((x) => x.id === aid)!;
  p.academyId = aid; p.emirate = a.emirate; p.age = Math.max(13, Math.min(18, p.age)); p.born = 2026 - p.age;
  if (!p.verifications.includes('academy')) p.verifications.push('academy');
}
export const FRIENDS_SEED = Object.keys(FRIEND_PLAN);

/* ---------------- Academy profiles ---------------- */
export type AcademyProfile = {
  tagline: string;
  vibes: { tag: string; pct: number }[]; // what members say it feels like (demo votes)
  hue: number;
  area: string;
  schedule: { day: string; time: string; group: string }[];
  trial: { price: number; note: string };
  facilities: string[];
  followers: number;
  coachIds: string[];
  attendance: number;
  retention: number;
};

export const ACADEMY_PROFILE: Record<string, AcademyProfile> = {
  a1: { tagline: 'Skills first, then the scoreboard.', vibes: [{ tag: 'Skills lab', pct: 82 }, { tag: 'Competitive', pct: 64 }, { tag: 'Elite pathway', pct: 48 }], hue: 350, area: 'Al Quoz, Dubai', schedule: [{ day: 'Mon', time: '17:00', group: 'U14' }, { day: 'Tue', time: '18:30', group: 'U16' }, { day: 'Thu', time: '18:30', group: 'U18' }, { day: 'Sat', time: '09:00', group: 'All groups' }], trial: { price: 0, note: 'First session free, no commitment' }, facilities: ['Indoor, AC', 'Hardwood', 'Video review room', 'Parking'], followers: 3180, coachIds: ['co0', 'co1'], attendance: 91, retention: 88 },
  a2: { tagline: 'Big city, bigger run.', vibes: [{ tag: 'Competitive', pct: 88 }, { tag: 'Fun first', pct: 52 }, { tag: 'Strict', pct: 41 }], hue: 22, area: 'Khalifa City, Abu Dhabi', schedule: [{ day: 'Sun', time: '17:30', group: 'U12/U14' }, { day: 'Tue', time: '19:00', group: 'U16/U18' }, { day: 'Wed', time: '19:00', group: 'U18' }, { day: 'Fri', time: '16:00', group: 'Open run' }], trial: { price: 0, note: 'Free trial + a 5v5 scrimmage' }, facilities: ['Indoor, AC', 'Hardwood', 'Gym'], followers: 2410, coachIds: ['co2', 'co3'], attendance: 87, retention: 82 },
  a3: { tagline: 'Where small kids get big handles.', vibes: [{ tag: 'Family', pct: 91 }, { tag: 'Fun first', pct: 76 }, { tag: 'Skills lab', pct: 58 }], hue: 190, area: 'Muwaileh, Sharjah', schedule: [{ day: 'Mon', time: '16:30', group: 'U10' }, { day: 'Wed', time: '16:30', group: 'U12' }, { day: 'Sat', time: '10:00', group: 'U14' }], trial: { price: 0, note: 'Free trial, parents welcome to watch' }, facilities: ['Indoor, AC', 'Parents lounge'], followers: 1260, coachIds: ['co4'], attendance: 94, retention: 91 },
  a4: { tagline: 'Built for the climb.', vibes: [{ tag: 'Elite pathway', pct: 79 }, { tag: 'Strict', pct: 66 }, { tag: 'Competitive', pct: 61 }], hue: 265, area: 'Al Jimi, Al Ain', schedule: [{ day: 'Tue', time: '17:00', group: 'U14/U16' }, { day: 'Thu', time: '17:00', group: 'U18' }, { day: 'Sat', time: '08:00', group: 'All groups' }], trial: { price: 50, note: 'Paid assessment day, credited if you join' }, facilities: ['Indoor, AC', 'Hardwood', 'Strength room'], followers: 890, coachIds: ['co5'], attendance: 85, retention: 79 },
  a5: { tagline: 'Mountain air, mountain work ethic.', vibes: [{ tag: 'Fun first', pct: 72 }, { tag: 'Family', pct: 69 }, { tag: 'Chill', pct: 55 }], hue: 140, area: 'Al Hamra, Ras Al Khaimah', schedule: [{ day: 'Mon', time: '17:30', group: 'U12/U14' }, { day: 'Thu', time: '17:30', group: 'U16' }, { day: 'Sat', time: '09:30', group: 'All groups' }], trial: { price: 0, note: 'Free trial any Monday' }, facilities: ['Outdoor, lit', 'Acrylic court'], followers: 640, coachIds: ['co6', 'co7'], attendance: 89, retention: 86 },
};
export const profileOf = (id: string) => ACADEMY_PROFILE[id];

/** Players who train at an academy (friends first). */
export const playersAt = (academyId: string, friendIds: string[]) =>
  PLAYERS.filter((p) => p.academyId === academyId).sort((a, b) => Number(friendIds.includes(b.id)) - Number(friendIds.includes(a.id)) || b.rating1v1 - a.rating1v1);
export const friendsAt = (academyId: string, friendIds: string[]) => PLAYERS.filter((p) => p.academyId === academyId && friendIds.includes(p.id));

/* ---------------- Posts (the Scene) ---------------- */
export type Author = { kind: 'academy' | 'coach' | 'player'; id: string };
export type Targeting = { emirate: Emirate | 'All'; maxAge: number; minRating: number };
export type Post = {
  id: string; by: Author; kind: 'run' | 'highlight' | 'clinic' | 'announce'; title: string; caption: string;
  hue: number; length: string; likes: number; ago: string; cta?: { label: string; to: string };
  sponsored?: Targeting; videoUrl?: string; mine?: boolean; sample: true;
};

export const POSTS: Post[] = [
  { id: 'po1', by: { kind: 'academy', id: 'a2' }, kind: 'run', title: 'Friday night 5v5', caption: 'Open to every level. Come test yourself against Capital Ballers.', hue: 350, length: '0:42', likes: 214, ago: '2h', cta: { label: 'See academy', to: '/academies/a2' }, sample: true },
  { id: 'po2', by: { kind: 'coach', id: 'co1' }, kind: 'clinic', title: 'Handles lab: Saturday 10:00', caption: 'Six spots. Two-ball series, change of pace, live reps. Bring a friend.', hue: 28, length: '', likes: 96, ago: '3h', cta: { label: 'Join group', to: '/groups?g=g2' }, sample: true },
  { id: 'po3', by: { kind: 'player', id: 'p3' }, kind: 'highlight', title: 'Step-back over a 6\'4', caption: 'Corniche Blacktop, game point.', hue: 200, length: '0:18', likes: 342, ago: '5h', cta: { label: 'View Passport', to: '/passport/p3' }, sample: true },
  { id: 'po4', by: { kind: 'academy', id: 'a3' }, kind: 'announce', title: 'U12 trials open', caption: 'First session free. Parents can watch from the lounge.', hue: 190, length: '', likes: 128, ago: '6h', cta: { label: 'Book free trial', to: '/academies/a3' }, sample: true },
  { id: 'po5', by: { kind: 'academy', id: 'a1' }, kind: 'highlight', title: 'U16s: 14 wins straight', caption: 'Film room Monday, work Tuesday. This is what the streak looks like.', hue: 350, length: '0:57', likes: 401, ago: '9h', cta: { label: 'See academy', to: '/academies/a1' }, sample: true },
  { id: 'po6', by: { kind: 'coach', id: 'co4' }, kind: 'run', title: 'Open run with coach', caption: 'Fridays 20:00. I run the games, you get live feedback.', hue: 48, length: '0:31', likes: 77, ago: '11h', cta: { label: 'Join group', to: '/groups?g=g5' }, sample: true },
  { id: 'po7', by: { kind: 'player', id: 'p5' }, kind: 'highlight', title: 'Chase-down block', caption: 'Capital Dome, Thursday session.', hue: 22, length: '0:12', likes: 188, ago: '14h', cta: { label: 'View Passport', to: '/passport/p5' }, sample: true },
  { id: 'po8', by: { kind: 'academy', id: 'a4' }, kind: 'run', title: 'Saturday 6am: the early crew', caption: 'Al Ain beats the heat. Indoor, cold, loud.', hue: 265, length: '0:36', likes: 92, ago: '1d', cta: { label: 'See academy', to: '/academies/a4' }, sample: true },
  { id: 'po9', by: { kind: 'academy', id: 'a5' }, kind: 'highlight', title: 'Mountain court sunset run', caption: 'Lights on, everyone in.', hue: 140, length: '0:24', likes: 154, ago: '1d', cta: { label: 'See academy', to: '/academies/a5' }, sample: true },
  { id: 'po10', by: { kind: 'coach', id: 'co0' }, kind: 'clinic', title: 'Shooting form lab: tonight 19:00', caption: 'Form, footwork, then game-speed reps. Five of eight spots gone.', hue: 350, length: '', likes: 143, ago: '1d', cta: { label: 'Join group', to: '/groups?g=g1' }, sample: true },
  // Ads: always labelled, only shown to players who match the audience.
  { id: 'ad1', by: { kind: 'academy', id: 'a2' }, kind: 'announce', title: 'Move up. Elite pathway open.', caption: 'U17/U18 spots at Capital Ballers. Free trial, full scrimmage.', hue: 22, length: '', likes: 0, ago: 'Ad', cta: { label: 'Book free trial', to: '/academies/a2' }, sponsored: { emirate: 'Dubai', maxAge: 18, minRating: 1300 }, sample: true },
  { id: 'ad2', by: { kind: 'academy', id: 'a3' }, kind: 'announce', title: 'Small kids, big handles.', caption: 'Sharjah U10 and U12 trial week.', hue: 190, length: '', likes: 0, ago: 'Ad', cta: { label: 'See academy', to: '/academies/a3' }, sponsored: { emirate: 'Sharjah', maxAge: 12, minRating: 0 }, sample: true },
];

export function adMatches(t: Targeting, p: { emirate: Emirate; age: number; rating: number }) {
  return (t.emirate === 'All' || t.emirate === p.emirate) && p.age <= t.maxAge && p.rating >= t.minRating;
}

export function authorOf(a: Author): { name: string; sub: string; role: string; to: string } {
  if (a.kind === 'academy') { const x = academy(a.id)!; return { name: x.name, sub: `${x.emirate} academy`, role: 'Academy', to: `/academies/${x.id}` }; }
  if (a.kind === 'coach') { const x = coach(a.id)!; return { name: x.name, sub: `${x.specialty[0]} coach`, role: 'Coach', to: `/coaches/${x.id}` }; }
  const x = player(a.id) ?? ME; return { name: x.name, sub: `${x.rating1v1} · ${x.position}`, role: 'Player', to: `/passport/${x.id}` };
}

/* ---------------- Coach groups: side-hustle sessions ---------------- */
export type Group = {
  id: string; coachId: string; title: string; kind: 'Shooting clinic' | 'Small group' | '1v1 lab' | 'Open run with coach' | 'Conditioning' | 'Fundamentals' | 'Film + court';
  courtId: string; when: string; price: number; spots: number; level: string; blurb: string; attendees: string[]; mine?: boolean; sample: true;
};
export const GROUPS: Group[] = [
  { id: 'g1', coachId: 'co0', title: 'Shooting form lab', kind: 'Shooting clinic', courtId: 'c4', when: 'Tonight 19:00', price: 60, spots: 8, level: 'All levels', blurb: 'Form, footwork, then game-speed reps. Video review of your release.', attendees: ['p3', 'p12', 'p30', 'p33', 'p34'], sample: true },
  { id: 'g2', coachId: 'co1', title: 'Handles lab', kind: 'Small group', courtId: 'c2', when: 'Sat 10:00', price: 60, spots: 6, level: '1200+', blurb: 'Two-ball series, change of pace, live reps against pressure.', attendees: ['p5', 'p36', 'p37', 'p38'], sample: true },
  { id: 'g3', coachId: 'co2', title: 'Big-man footwork', kind: 'Small group', courtId: 'c6', when: 'Sun 17:00', price: 50, spots: 8, level: 'All levels', blurb: 'Post footwork, sealing, finishing through contact.', attendees: ['p39', 'p40', 'p41'], sample: true },
  { id: 'g4', coachId: 'co3', title: 'Finishing 1v1 lab', kind: '1v1 lab', courtId: 'c9', when: 'Sat 16:00', price: 70, spots: 6, level: '1300+', blurb: 'Counters, euro, floaters: 1v1 reps that count toward your rating if both agree.', attendees: ['p17', 'p42'], sample: true },
  { id: 'g5', coachId: 'co4', title: 'Open run with coach', kind: 'Open run with coach', courtId: 'c5', when: 'Fri 20:00', price: 25, spots: 15, level: 'Open', blurb: 'Coach runs the games and stops play to teach. Good first step if you are new.', attendees: ['p9', 'p14', 'p21', 'p43', 'p44', 'p45', 'p46', 'p47', 'p10'], sample: true },
  { id: 'g6', coachId: 'co5', title: 'Hoopers conditioning', kind: 'Conditioning', courtId: 'c11', when: 'Wed 06:00', price: 40, spots: 10, level: 'All levels', blurb: 'Basketball-specific conditioning, safe for growing players.', attendees: ['p11', 'p13', 'p15', 'p16', 'p18', 'p19'], sample: true },
  { id: 'g7', coachId: 'co6', title: 'U12 fundamentals', kind: 'Fundamentals', courtId: 'c12', when: 'Sat 09:00', price: 45, spots: 10, level: 'U12', blurb: 'Dribble, pass, pivot, finish. Parents can watch.', attendees: ['p20', 'p22', 'p23', 'p24', 'p26', 'p27', 'p28'], sample: true },
  { id: 'g8', coachId: 'co7', title: 'Defense IQ: film + court', kind: 'Film + court', courtId: 'c3', when: 'Thu 19:30', price: 55, spots: 8, level: '1200+', blurb: '30 minutes of film, then the same reads live on court.', attendees: ['p29', 'p31', 'p32'], sample: true },
];
export const friendsIn = (g: Group, friendIds: string[]) => g.attendees.filter((a) => friendIds.includes(a));

/* ---------------- Requests & campaigns ---------------- */
export type TrialRequest = { id: string; academyId: string; playerId: string; session: string; status: 'pending' | 'confirmed'; sent: string };
export const TRIALS_SEED: TrialRequest[] = [
  { id: 'tr1', academyId: 'a1', playerId: 'p8', session: 'Tue 18:30 · U16', status: 'pending', sent: '1h ago' },
  { id: 'tr2', academyId: 'a1', playerId: 'p11', session: 'Sat 09:00 · All groups', status: 'pending', sent: '4h ago' },
  { id: 'tr3', academyId: 'a1', playerId: 'p19', session: 'Thu 18:30 · U18', status: 'confirmed', sent: '1d ago' },
];

export type Campaign = { id: string; postId: string; by: Author; audience: Targeting; budgetPerDay: number; days: number; spent: number; est: { reach: number }; started: string };

/** Honest estimate: AED 15 CPM, capped by a demo audience size × frequency 3. Real numbers come from the ad server. */
export const DEMO_NETWORK = 12000;
export function estimateReach(t: Targeting, budgetPerDay: number, days: number) {
  const share = PLAYERS.filter((p) => adMatches(t, { emirate: p.emirate, age: p.age, rating: p.rating1v1 })).length / PLAYERS.length;
  const audience = Math.round(DEMO_NETWORK * share);
  const bought = Math.round(((budgetPerDay * days) / 15) * 1000);
  return { audience, reach: Math.min(bought, audience * 3), capped: bought > audience * 3 };
}

export const coachIdentity = COACHES[0].id; // the demo coach who "is" the viewer in Coach role
export const academyIdentity = 'a1'; // the demo academy that "is" the viewer in Academy role
