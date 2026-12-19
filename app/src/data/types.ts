export type Emirate = 'Abu Dhabi' | 'Dubai' | 'Sharjah' | 'Ajman' | 'Umm Al Quwain' | 'Ras Al Khaimah' | 'Fujairah' | 'Al Ain';
export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';
export type Role = 'player' | 'parent' | 'coach' | 'academy' | 'scout' | 'federation';

export type Skills = { scoring: number; handles: number; shooting: number; defense: number; athleticism: number; iq: number };

export type Verification = 'identity' | 'academy' | 'registered' | 'ai-tracked';

export type GameRecord = {
  id: string;
  date: string;
  mode: '1v1' | '5v5';
  opponent: string;
  opponentId?: string;
  court: string;
  score: [number, number];
  won: boolean;
  delta: number;
  verifiedBy: 'AI referee' | 'Coach' | 'Event official';
  stats: { pts: number; fg: string; threes: string; ast?: number; reb?: number; stl?: number };
};

export type Evaluation = { id: string; coach: string; date: string; summary: string; scores: Partial<Skills>; focus: string[] };
export type SkillTest = { name: string; unit: string; value: number; best: number; percentile: number; lowerIsBetter?: boolean };
export type Move = { from: string; to: string; date: string; kind: 'academy' | 'school' | 'country' };

export type Player = {
  id: string;
  name: string;
  handle: string;
  age: number;
  born: number;
  position: Position;
  heightCm: number;
  emirate: Emirate;
  nationality: string;
  academyId?: string;
  school: string;
  rating1v1: number;
  rating5v5: number;
  games: number;
  wins: number;
  streak: number;
  skills: Skills;
  history: number[];      // 1v1 rating, last 12 months
  verifications: Verification[];
  kingOf: string[];       // court ids
  log: GameRecord[];
  evaluations: Evaluation[];
  tests: SkillTest[];
  moves: Move[];
  sample: true;
};

export type Court = {
  id: string;
  name: string;
  area: string;
  emirate: Emirate;
  x: number; y: number; // stylized map coords (0..400, 0..300)
  lat: number; lng: number; // real-world position (area centre for demo courts)
  indoor: boolean;
  surface: string;
  kingId?: string;
  defenses: number;
  liveRun?: boolean;
  hoopers: number;
};

export type Run = { id: string; courtId: string; host: string; hostId: string; when: string; startsInMin: number; format: '3v3' | '4v4' | '5v5' | '1v1 ladder'; level: string; spots: number; filled: number; minRating?: number; fee?: number };

export type Coach = { id: string; name: string; specialty: string[]; emirate: Emirate; rating: number; reviews: number; rate: number; years: number; verified: boolean; certs: string[]; bio: string; languages: string[]; slots: string[]; clients: number; responseMins: number };

export type Academy = { id: string; name: string; emirate: Emirate; players: number; coaches: number; courts: number; founded: number; ageGroups: string[]; monthlyFee: number; avgImprovement: number; sample: true };

export type CourtSlot = { id: string; academyId: string; venue: string; emirate: Emirate; day: string; time: string; durationH: number; price: number; indoor: true; booked: boolean; ac: boolean };

export type TBREvent = { id: string; name: string; kind: 'Championship' | 'Qualifier' | 'Open' | 'League'; date: string; city: Emirate; minRating: number; spots: number; entrants: number; status: 'open' | 'live' | 'closed' | 'soon'; bracket?: number; prize?: string; ageGroup: string };

export type Challenge = { id: string; fromId: string; toId: string; courtId: string; when: string; status: 'pending' | 'accepted' | 'declined' | 'played'; mode: '1v1'; firstTo: number; message?: string };

export type Notification = { id: string; kind: 'challenge' | 'run' | 'report' | 'booking' | 'rating' | 'event' | 'scout' | 'social'; text: string; ago: string; unread: boolean; to?: string };
