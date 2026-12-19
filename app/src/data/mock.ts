/**
 * DEMO DATA — every player, coach, academy, court and event below is fictional
 * and generated from a fixed seed. Nothing here is a real person, partner or result.
 * Swap for Supabase queries once the backend is live (see src/lib/integrations.ts).
 */
import type { Academy, Challenge, Coach, Court, CourtSlot, Emirate, GameRecord, Notification, Player, Position, Run, Skills, TBREvent, Verification } from './types';
import { delta } from '../lib/rating';

let seed = 20261219;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const int = (lo: number, hi: number) => Math.floor(lo + rnd() * (hi - lo + 1));
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const FIRST = ['Adam', 'Yousef', 'Karim', 'Rayan', 'Omar', 'Zaid', 'Leo', 'Malik', 'Daniel', 'Hamdan', 'Arjun', 'Nikolai', 'Tariq', 'Elias', 'Kofi', 'Mateo', 'Faris', 'Idris', 'Sami', 'Jude', 'Ilyas', 'Marcus', 'Rami', 'Theo', 'Aziz', 'Noah', 'Khalid', 'Dev', 'Luka', 'Bilal', 'Sultan', 'Andre', 'Jamal', 'Ziad', 'Ivan', 'Hassan', 'Kai', 'Nasser', 'Ethan', 'Musa'];
const LAST = ['Rahimi', 'Haddad', 'Mansour', 'Okafor', 'Petrov', 'Nair', 'Saleh', 'Costa', 'Al Amiri', 'Farouk', 'Mendes', 'Qureshi', 'Boateng', 'Khoury', 'Varga', 'Hassan', 'Darwish', 'Silva', 'Menon', 'Obi', 'Kovac', 'Al Suwaidi', 'Reyes', 'Aziz', 'Bakr', 'Lindqvist', 'Rizvi', 'Adeyemi', 'Nasser', 'Dimitrov'];
const NATS = ['UAE', 'Egypt', 'Jordan', 'Lebanon', 'Nigeria', 'India', 'Philippines', 'Serbia', 'UK', 'USA', 'Pakistan', 'Syria', 'Brazil', 'Ghana', 'Canada'];
const POS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];
const EMIRATES: Emirate[] = ['Dubai', 'Dubai', 'Dubai', 'Abu Dhabi', 'Abu Dhabi', 'Sharjah', 'Sharjah', 'Ajman', 'Al Ain', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain'];
const SCHOOLS = ['Marina International', 'Desert Rose School', 'Gulf Coast Academy', 'Al Noor Private', 'Crescent British', 'Falcon American School', 'Oasis Secondary', 'Harbor Prep'];

export const ACADEMIES: Academy[] = [
  { id: 'a1', name: 'Northside Hoops Academy', emirate: 'Dubai', players: 184, coaches: 9, courts: 3, founded: 2016, ageGroups: ['U10', 'U12', 'U14', 'U16', 'U18'], monthlyFee: 850, avgImprovement: 11.4, sample: true },
  { id: 'a2', name: 'Capital Ballers', emirate: 'Abu Dhabi', players: 142, coaches: 7, courts: 2, founded: 2018, ageGroups: ['U12', 'U14', 'U16', 'U18'], monthlyFee: 780, avgImprovement: 9.1, sample: true },
  { id: 'a3', name: 'Corniche Skills Lab', emirate: 'Sharjah', players: 96, coaches: 5, courts: 1, founded: 2020, ageGroups: ['U10', 'U12', 'U14'], monthlyFee: 600, avgImprovement: 12.8, sample: true },
  { id: 'a4', name: 'Oasis Elite Basketball', emirate: 'Al Ain', players: 71, coaches: 4, courts: 1, founded: 2019, ageGroups: ['U14', 'U16', 'U18'], monthlyFee: 650, avgImprovement: 8.3, sample: true },
  { id: 'a5', name: 'Mountain View Hoops', emirate: 'Ras Al Khaimah', players: 58, coaches: 3, courts: 1, founded: 2021, ageGroups: ['U12', 'U14', 'U16'], monthlyFee: 520, avgImprovement: 10.2, sample: true },
];

export const COURTS: Court[] = [
  { id: 'c1', lat: 25.1136, lng: 55.2003, name: 'The Cage', area: 'Al Barsha', emirate: 'Dubai', x: 262, y: 108, indoor: false, surface: 'Acrylic', defenses: 0, hoopers: 0 },
  { id: 'c2', lat: 25.0805, lng: 55.1403, name: 'Marina Rooftop', area: 'Dubai Marina', emirate: 'Dubai', x: 250, y: 114, indoor: false, surface: 'Sport tile', defenses: 0, hoopers: 0 },
  { id: 'c3', lat: 25.2399, lng: 55.3325, name: 'Creek Park Courts', area: 'Oud Metha', emirate: 'Dubai', x: 274, y: 96, indoor: false, surface: 'Asphalt', defenses: 0, hoopers: 0 },
  { id: 'c4', lat: 25.153, lng: 55.242, name: 'Northside Arena', area: 'Al Quoz', emirate: 'Dubai', x: 266, y: 102, indoor: true, surface: 'Hardwood', defenses: 0, hoopers: 0 },
  { id: 'c5', lat: 24.4764, lng: 54.341, name: 'Corniche Blacktop', area: 'Corniche', emirate: 'Abu Dhabi', x: 172, y: 150, indoor: false, surface: 'Acrylic', defenses: 0, hoopers: 0 },
  { id: 'c6', lat: 24.4196, lng: 54.577, name: 'Capital Dome', area: 'Khalifa City', emirate: 'Abu Dhabi', x: 190, y: 166, indoor: true, surface: 'Hardwood', defenses: 0, hoopers: 0 },
  { id: 'c7', lat: 24.542, lng: 54.433, name: 'Saadiyat Courts', area: 'Saadiyat', emirate: 'Abu Dhabi', x: 180, y: 142, indoor: false, surface: 'Sport tile', defenses: 0, hoopers: 0 },
  { id: 'c8', lat: 25.3256, lng: 55.3864, name: 'Al Majaz Hoops', area: 'Al Majaz', emirate: 'Sharjah', x: 284, y: 86, indoor: false, surface: 'Acrylic', defenses: 0, hoopers: 0 },
  { id: 'c9', lat: 25.293, lng: 55.459, name: 'Skills Lab Gym', area: 'Muwaileh', emirate: 'Sharjah', x: 292, y: 92, indoor: true, surface: 'Hardwood', defenses: 0, hoopers: 0 },
  { id: 'c10', lat: 25.411, lng: 55.438, name: 'Ajman Beach Court', area: 'Corniche', emirate: 'Ajman', x: 292, y: 77, indoor: false, surface: 'Asphalt', defenses: 0, hoopers: 0 },
  { id: 'c11', lat: 24.242, lng: 55.736, name: 'Oasis Hall', area: 'Al Jimi', emirate: 'Al Ain', x: 306, y: 196, indoor: true, surface: 'Hardwood', defenses: 0, hoopers: 0 },
  { id: 'c12', lat: 25.696, lng: 55.782, name: 'Mountain Court', area: 'Al Hamra', emirate: 'Ras Al Khaimah', x: 324, y: 44, indoor: false, surface: 'Acrylic', defenses: 0, hoopers: 0 },
  { id: 'c13', lat: 25.1288, lng: 56.3265, name: 'East Coast Run', area: 'Fujairah City', emirate: 'Fujairah', x: 364, y: 112, indoor: false, surface: 'Asphalt', defenses: 0, hoopers: 0 },
  { id: 'c14', lat: 25.565, lng: 55.555, name: 'UAQ Waterfront', area: 'Old Town', emirate: 'Umm Al Quwain', x: 302, y: 66, indoor: false, surface: 'Sport tile', defenses: 0, hoopers: 0 },
];

function skillsFor(pos: Position, base: number): Skills {
  const b = (n: number) => clamp(Math.round(base + n + (rnd() - 0.5) * 18), 35, 98);
  const tilt: Record<Position, number[]> = {
    PG: [2, 10, 5, -2, 2, 8], SG: [8, 4, 10, -2, 2, 2], SF: [5, 2, 3, 4, 5, 2], PF: [3, -6, -4, 8, 8, 0], C: [2, -10, -8, 10, 6, -2],
  };
  const t = tilt[pos];
  return { scoring: b(t[0]), handles: b(t[1]), shooting: b(t[2]), defense: b(t[3]), athleticism: b(t[4]), iq: b(t[5]) };
}

function makePlayer(i: number): Player {
  const first = FIRST[i % FIRST.length];
  const last = LAST[(i * 7 + 3) % LAST.length];
  const age = i === 0 ? 17 : int(11, 24);
  const pos = pick(POS);
  const skillBase = clamp(48 + (age - 11) * 1.6 + rnd() * 22, 40, 90);
  const r1 = Math.round(clamp(950 + skillBase * 11 + (rnd() - 0.5) * 220, 900, 2050));
  const history: number[] = [];
  let r = r1 - int(60, 260);
  for (let m = 0; m < 12; m++) { r += Math.round((r1 - r) / (12 - m) + (rnd() - 0.4) * 30); history.push(m === 11 ? r1 : r); }
  const games = int(8, 120);
  const wins = Math.round(games * clamp(0.3 + (r1 - 1000) / 1800, 0.25, 0.85));
  const verif: Verification[] = ['identity', 'ai-tracked'];
  const academy = age < 19 && rnd() > 0.25 ? pick(ACADEMIES).id : undefined;
  if (academy) verif.push('academy');
  if (rnd() > 0.45) verif.push('registered');
  const emirate = academy ? ACADEMIES.find((a) => a.id === academy)!.emirate : pick(EMIRATES);
  return {
    id: `p${i}`,
    name: `${first} ${last}`,
    handle: `@${first.toLowerCase()}${last.split(' ').pop()!.toLowerCase().slice(0, 3)}${i}`,
    age, born: 2026 - age, position: pos,
    heightCm: { PG: int(168, 186), SG: int(175, 193), SF: int(183, 200), PF: int(190, 206), C: int(196, 215) }[pos],
    emirate, nationality: pick(NATS), academyId: academy, school: age < 19 ? pick(SCHOOLS) : '—',
    rating1v1: r1, rating5v5: Math.round(clamp(r1 + (rnd() - 0.5) * 180, 900, 2050)),
    games, wins, streak: int(-3, 7),
    skills: skillsFor(pos, skillBase), history, verifications: verif, kingOf: [], log: [], evaluations: [], tests: [], moves: [], sample: true,
  };
}

export const PLAYERS: Player[] = Array.from({ length: 48 }, (_, i) => makePlayer(i));

// The demo "you" — a 17-year-old guard who moved from Cairo to Dubai.
export const ME = PLAYERS[0];
Object.assign(ME, {
  name: 'Adam Rahimi', handle: '@adamr', position: 'PG', heightCm: 183, emirate: 'Dubai', nationality: 'Egypt', academyId: 'a1', school: 'Marina International',
  rating1v1: 1586, rating5v5: 1512, games: 64, wins: 41, streak: 4,
  skills: { scoring: 78, handles: 86, shooting: 71, defense: 64, athleticism: 76, iq: 82 },
  history: [1318, 1342, 1361, 1355, 1398, 1421, 1447, 1462, 1501, 1530, 1561, 1586],
  verifications: ['identity', 'academy', 'registered', 'ai-tracked'],
  moves: [
    { from: 'Cairo Youth League', to: 'Northside Hoops Academy', date: 'Aug 2024', kind: 'country' },
    { from: 'Crescent British', to: 'Marina International', date: 'Sep 2025', kind: 'school' },
  ],
} satisfies Partial<Player>);

// Kings of the court: highest rated active player per court
for (const c of COURTS) {
  const locals = PLAYERS.filter((p) => p.emirate === c.emirate && p.id !== 'p0');
  const king = locals.sort((a, b) => b.rating1v1 - a.rating1v1)[int(0, Math.min(2, locals.length - 1))];
  if (king) { c.kingId = king.id; king.kingOf.push(c.id); c.defenses = int(1, 14); }
  c.liveRun = rnd() > 0.55;
  c.hoopers = c.liveRun ? int(6, 22) : int(0, 5);
}
// You hold The Cage.
const cage = COURTS[0];
const prevKing = PLAYERS.find((p) => p.id === cage.kingId);
if (prevKing) prevKing.kingOf = prevKing.kingOf.filter((k) => k !== 'c1');
cage.kingId = 'p0'; cage.defenses = 6; ME.kingOf = ['c1'];

const COACH_NAMES = ['Coach Tarek Salem', 'Coach Nina Petrova', 'Coach Marcus Bell', 'Coach Faisal Al Hammadi', 'Coach Ravi Iyer', 'Coach Joanna Cruz', 'Coach Ahmed Zaki', 'Coach Stefan Novak', 'Coach Layla Aoun', 'Coach Chidi Eze'];
const SPECS = [['Shooting', 'Form'], ['Ball handling', 'Guards'], ['Big man', 'Post'], ['Strength', 'Athletic dev'], ['IQ', 'Film study'], ['Defense', 'Footwork'], ['Youth U10', 'Fundamentals'], ['1v1 moves', 'Finishing']];
export const COACHES: Coach[] = COACH_NAMES.map((name, i) => ({
  id: `co${i}`, name, specialty: SPECS[i % SPECS.length], emirate: pick(['Dubai', 'Dubai', 'Abu Dhabi', 'Sharjah', 'Al Ain'] as Emirate[]),
  rating: Math.round((4.4 + rnd() * 0.6) * 10) / 10, reviews: int(12, 240), rate: int(15, 45) * 10, years: int(3, 18),
  verified: i % 4 !== 3, certs: pick([['FIBA Level 2'], ['FIBA Level 1', 'First aid'], ['NASM-CPT', 'FIBA Level 1'], ['UEFA-style youth cert', 'First aid']]),
  bio: pick([
    'Former semi-pro guard. I break your game down on film, then we rebuild it rep by rep.',
    'I coach the details nobody films: footwork, spacing, reads. Players leave thinking faster.',
    'Strength and athletic development for basketball. Safe, measured, built for growing players.',
    'Fifteen years coaching youth. Fundamentals first, confidence always.',
  ]),
  languages: pick([['English', 'Arabic'], ['English'], ['English', 'Hindi'], ['Arabic', 'French'], ['English', 'Serbian']]),
  slots: ['Today 18:00', 'Today 20:00', 'Tomorrow 07:00', 'Tomorrow 17:30', 'Sat 10:00', 'Sat 16:00'].filter(() => rnd() > 0.3),
  clients: int(8, 60), responseMins: int(4, 90),
}));

// Game log + evals + tests for every player (cheap, deterministic)
for (const p of PLAYERS) {
  let rr = p.rating1v1;
  const log: GameRecord[] = [];
  for (let g = 0; g < 10; g++) {
    const opp = PLAYERS[(int(1, PLAYERS.length - 1) + g) % PLAYERS.length];
    if (opp.id === p.id) continue;
    const won = rnd() < 0.45 + (p.rating1v1 - opp.rating1v1) / 1400 + (p.id === 'p0' && g < 4 ? 0.5 : 0);
    const mine = won ? 11 : int(4, 10);
    const theirs = won ? int(3, 10) : 11;
    const d = delta(rr, opp.rating1v1, won, p.games, Math.abs(mine - theirs));
    const c = pick(COURTS);
    log.push({
      id: `${p.id}g${g}`, date: `Dec ${Math.max(1, 18 - g * 2)}`, mode: g % 4 === 3 ? '5v5' : '1v1', opponent: opp.name, opponentId: opp.id, court: c.name,
      score: [mine, theirs], won, delta: d, verifiedBy: g % 5 === 4 ? 'Coach' : 'AI referee',
      stats: { pts: mine, fg: `${Math.ceil(mine / 1.6)}/${Math.ceil(mine / 1.6) + int(2, 8)}`, threes: `${int(0, 4)}/${int(4, 9)}`, stl: int(0, 4) },
    });
    rr -= d;
  }
  p.log = log;
  p.evaluations = [
    { id: `${p.id}e1`, coach: pick(COACH_NAMES), date: 'Dec 2026', summary: 'Sharper decisions out of the pick and roll. Still drifts on closeouts late in sessions.', scores: { iq: p.skills.iq, defense: p.skills.defense }, focus: ['Closeout footwork', 'Weak-hand finishing'] },
    { id: `${p.id}e2`, coach: pick(COACH_NAMES), date: 'Oct 2026', summary: 'Shooting base is cleaner and release is quicker. Needs to hunt his shot more in games.', scores: { shooting: p.skills.shooting - 4 }, focus: ['Catch-and-shoot volume', 'Shot selection'] },
  ];
  p.tests = [
    { name: 'Vertical jump', unit: 'cm', value: int(48, 78), best: 0, percentile: int(40, 96) },
    { name: 'Lane agility', unit: 's', value: Math.round((10.4 + rnd() * 2.4) * 100) / 100, best: 0, percentile: int(35, 95), lowerIsBetter: true },
    { name: '3/4 court sprint', unit: 's', value: Math.round((3.1 + rnd() * 0.6) * 100) / 100, best: 0, percentile: int(35, 95), lowerIsBetter: true },
    { name: 'Spot-up 3PT (of 25)', unit: '', value: int(8, 19), best: 0, percentile: int(30, 97) },
    { name: 'Free throws (of 20)', unit: '', value: int(11, 19), best: 0, percentile: int(30, 97) },
  ];
}
ME.tests = [
  { name: 'Vertical jump', unit: 'cm', value: 71, best: 71, percentile: 88 },
  { name: 'Lane agility', unit: 's', value: 10.92, best: 10.92, percentile: 84, lowerIsBetter: true },
  { name: '3/4 court sprint', unit: 's', value: 3.21, best: 3.19, percentile: 81, lowerIsBetter: true },
  { name: 'Spot-up 3PT (of 25)', unit: '', value: 15, best: 16, percentile: 74 },
  { name: 'Free throws (of 20)', unit: '', value: 17, best: 18, percentile: 86 },
];

export const RUNS: Run[] = [
  { id: 'r1', courtId: 'c1', host: PLAYERS[5].name, hostId: 'p5', when: 'Tonight 21:00', startsInMin: 95, format: '5v5', level: 'Open', spots: 15, filled: 11 },
  { id: 'r2', courtId: 'c4', host: PLAYERS[9].name, hostId: 'p9', when: 'Tonight 20:00', startsInMin: 35, format: '4v4', level: '1400+', spots: 12, filled: 10, minRating: 1400, fee: 25 },
  { id: 'r3', courtId: 'c3', host: PLAYERS[12].name, hostId: 'p12', when: 'Tomorrow 07:00', startsInMin: 700, format: '3v3', level: 'Open', spots: 12, filled: 4 },
  { id: 'r4', courtId: 'c5', host: PLAYERS[17].name, hostId: 'p17', when: 'Tonight 22:00', startsInMin: 155, format: '5v5', level: 'Open', spots: 15, filled: 13 },
  { id: 'r5', courtId: 'c8', host: PLAYERS[21].name, hostId: 'p21', when: 'Fri 19:30', startsInMin: 1800, format: '1v1 ladder', level: '1200+', spots: 16, filled: 9, minRating: 1200 },
  { id: 'r6', courtId: 'c6', host: PLAYERS[25].name, hostId: 'p25', when: 'Sat 18:00', startsInMin: 3200, format: '5v5', level: 'U18', spots: 20, filled: 7, fee: 30 },
  { id: 'r7', courtId: 'c2', host: PLAYERS[30].name, hostId: 'p30', when: 'Tonight 23:00', startsInMin: 215, format: '3v3', level: 'Open', spots: 9, filled: 8 },
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const SLOTS: CourtSlot[] = [];
ACADEMIES.forEach((a) => {
  for (let d = 0; d < 7; d++) {
    for (const t of ['06:00', '09:00', '13:00', '15:00', '22:00']) {
      if (rnd() > 0.55) SLOTS.push({ id: `s${SLOTS.length}`, academyId: a.id, venue: `${a.name} Hall`, emirate: a.emirate, day: DAYS[d], time: t, durationH: rnd() > 0.5 ? 1 : 2, price: int(18, 40) * 10, indoor: true, booked: rnd() > 0.78, ac: true });
    }
  }
});

export const EVENTS: TBREvent[] = [
  { id: 'e1', name: 'TBR Winter Trial', kind: 'Championship', date: 'Jan 24, 2027', city: 'Dubai', minRating: 1500, spots: 32, entrants: 27, status: 'open', bracket: 32, ageGroup: 'Open', prize: 'Title belt + season seeding' },
  { id: 'e2', name: 'Capital Qualifier', kind: 'Qualifier', date: 'Jan 10, 2027', city: 'Abu Dhabi', minRating: 1300, spots: 64, entrants: 41, status: 'open', bracket: 16, ageGroup: 'Open' },
  { id: 'e3', name: 'U16 Rising Trial', kind: 'Open', date: 'Jan 17, 2027', city: 'Sharjah', minRating: 0, spots: 48, entrants: 30, status: 'open', bracket: 16, ageGroup: 'U16' },
  { id: 'e4', name: 'Night Trial: Cage Edition', kind: 'Open', date: 'Tonight', city: 'Dubai', minRating: 1200, spots: 16, entrants: 16, status: 'live', bracket: 16, ageGroup: 'Open' },
  { id: 'e5', name: 'TBR Summer League', kind: 'League', date: 'Jun 2027', city: 'Dubai', minRating: 0, spots: 24, entrants: 0, status: 'soon', ageGroup: 'U18 / Open' },
];

export const CHALLENGES: Challenge[] = [
  { id: 'ch1', fromId: 'p7', toId: 'p0', courtId: 'c1', when: 'Today 20:30', status: 'pending', mode: '1v1', firstTo: 11, message: 'Heard you hold The Cage. Not for long.' },
  { id: 'ch2', fromId: 'p0', toId: 'p14', courtId: 'c3', when: 'Sat 17:00', status: 'accepted', mode: '1v1', firstTo: 11 },
];

export const NOTIFICATIONS: Notification[] = [
  { id: 'n1', kind: 'challenge', text: `${PLAYERS[7].name} challenged you to a 1v1 at The Cage`, ago: '4m', unread: true, to: '/play' },
  { id: 'n2', kind: 'rating', text: 'You climbed to #3 in Dubai U18 (1v1)', ago: '1h', unread: true, to: '/rankings' },
  { id: 'n3', kind: 'scout', text: 'A verified club scout added you to a shortlist', ago: '3h', unread: true, to: '/passport/p0' },
  { id: 'n4', kind: 'run', text: '4v4 at Northside Arena has 2 spots left', ago: '5h', unread: false, to: '/runs' },
  { id: 'n5', kind: 'report', text: 'Your December progress report is ready', ago: '1d', unread: false, to: '/reports' },
];

export const player = (id?: string) => PLAYERS.find((p) => p.id === id);
export const court = (id?: string) => COURTS.find((c) => c.id === id);
export const academy = (id?: string) => ACADEMIES.find((a) => a.id === id);
export const coach = (id?: string) => COACHES.find((c) => c.id === id);
export const emirates: Emirate[] = ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah', 'Al Ain'];
