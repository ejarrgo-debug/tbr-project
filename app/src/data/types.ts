export type Emirate = 'Abu Dhabi' | 'Dubai' | 'Sharjah' | 'Ajman' | 'Umm Al Quwain' | 'Ras Al Khaimah' | 'Fujairah' | 'Al Ain';
export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';
export type Role = 'player' | 'parent' | 'coach' | 'academy' | 'scout' | 'federation';

export type Skills = { scoring: number; handles: number; shooting: number; defense: number; athleticism: number; iq: number };
export type Verification = 'identity' | 'academy' | 'registered' | 'ai-tracked';

/** A public Passport row. Exact birth date is never exposed; only the birth year. */
export type Player = {
  id: string;
  photo?: string;
  profileId?: string;
  guardianId?: string;
  name: string;
  handle: string;
  age: number;
  born: number;
  position?: Position;
  heightCm?: number;
  emirate?: Emirate;
  nationality?: string;
  school?: string;
  academyId?: string;
  academyConfirmed: boolean;
  rating1v1: number;
  rating5v5: number;
  games: number;
  wins: number;
  verifications: Verification[];
  isPublic: boolean;
};

export type GameRecord = {
  id: string;
  date: string;
  at: string;
  mode: '1v1' | '5v5';
  opponent: string;
  opponentId: string;
  court: string;
  courtId?: string;
  score: [number, number]; // [this player, opponent]
  won: boolean;
  delta: number;
  status: 'pending' | 'confirmed' | 'disputed';
  verifiedBy: string;
};

export type Evaluation = { id: string; coach: string; coachVerified: boolean; date: string; summary: string; scores: Partial<Skills>; focus: string[] };
export type SkillTest = { id: string; name: string; unit: string; value: number; best: number; lowerIsBetter: boolean; selfReported: boolean; date: string };
export type Move = { from: string; to: string; date: string; kind: 'academy' | 'school' | 'country' };

export type PlayerDetail = {
  player: Player;
  games: GameRecord[];
  history: number[]; // 1v1 rating after each confirmed 1v1 game, oldest first (ends at the current rating)
  evaluations: Evaluation[];
  tests: SkillTest[];
  moves: Move[];
  skills?: Skills;   // latest coach scores, only when a coach has evaluated them
  kingOf: Court[];
  streak: number;
};

export type Court = {
  id: string;
  name: string;
  area: string;
  emirate: Emirate;
  lat: number; lng: number;
  x: number; y: number; // stylized-map fallback position (0..400, 0..300), derived from lat/lng
  indoor: boolean;
  surface: string;
  kingId?: string;
  kingName?: string;
  defenses: number;
  createdBy?: string;
};

export type Run = {
  id: string; courtId: string; hostId: string; host: string;
  startsAt: string; when: string; startsInMin: number;
  format: string; level: string; spots: number; filled: number; players: string[];
  minRating?: number; fee?: number;
};

export type Coach = { id: string; profileId: string; name: string; photo?: string; specialty: string[]; emirate?: Emirate; rate: number; years?: number; verified: boolean; certs: string[]; bio: string; languages: string[]; headline?: string };

export type ScheduleRow = { day: string; time: string; group: string };
export type Academy = {
  id: string; ownerId: string; name: string; photo?: string; emirate: Emirate; area: string; tagline: string; vibes: string[];
  schedule: ScheduleRow[]; trialPrice: number; trialNote: string; facilities: string[]; ageGroups: string[];
  founded?: number; monthlyFee?: number; licensed: boolean; hue: number;
};

export type CourtSlot = { id: string; academyId: string; venue: string; startsAt: string; durationH: number; price: number; booked: boolean; requested?: boolean };

export type TBREvent = {
  id: string; name: string; kind: string; startsOn: string; emirate?: Emirate; minRating: number; spots: number; entrants: number;
  ageGroup: string; status: string; sanctioned: boolean; organizerName: string; description: string; prize: string; organizerId?: string; players: string[];
};

export type Challenge = { id: string; from: Player; to: Player; courtId?: string; when: string; status: 'pending' | 'accepted' | 'declined' | 'played' | 'disputed'; firstTo: number; message?: string };

export type Group = {
  id: string; coachId: string; coachName: string; coachVerified: boolean; title: string; kind: string; courtId?: string;
  whenLabel: string; price: number; spots: number; level: string; blurb: string; members: string[];
};

export type Author = { kind: 'academy' | 'coach' | 'player'; id: string; name: string; photo?: string; sub: string; to: string; verified: boolean };
export type Post = {
  id: string; authorId: string; by: Author; kind: 'run' | 'highlight' | 'clinic' | 'announce'; title: string; caption: string;
  videoUrl?: string; linkUrl?: string; cta?: { label: string; to: string }; createdAt: string; ago: string; likes: number; liked: boolean;
  campaignId?: string; mine: boolean;
};

export type Targeting = { emirate: Emirate | 'All'; maxAge: number; minRating: number };
export type Campaign = { id: string; postId: string; postTitle: string; audience: Targeting; budgetPerDay: number; days: number; reach: number; createdAt: string; status: string };

export type Booking = { id: string; kind: 'coach' | 'court'; coachId?: string; coachName?: string; slotId?: string; playerId?: string; playerName?: string; buyerId: string; startsAt?: string; label: string; note: string; status: string; amount: number; createdAt: string };

export type TrialRequest = { id: string; academyId: string; academyName?: string; player: Player; session: string; status: 'pending' | 'confirmed' | 'declined'; createdAt: string };

export type InboxItem = { id: string; kind: 'challenge' | 'result' | 'friend' | 'trial' | 'booking' | 'member'; text: string; to: string; at: string };

export type AnnouncementKind = 'news' | 'event' | 'collab' | 'update' | 'alert' | 'offer';
export type Announcement = {
  id: string; kind: AnnouncementKind; title: string; body: string; linkUrl?: string; linkLabel?: string;
  audience: 'all' | Role; emirate?: Emirate; pinned: boolean; expiresAt?: string; createdAt: string;
};
export type ActivityItem = { id: string; kind: 'run' | 'event' | 'group' | 'post'; text: string; sub: string; to: string; at: string; by?: string };
export type AppStats = { users: number; new_users_7d: number; players: number; coaches: number; academies: number; courts: number; runs: number; posts: number; games: number };
