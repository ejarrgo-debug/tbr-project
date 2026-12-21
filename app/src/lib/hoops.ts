// Hoops Today data: basketball headlines and NBA scores from /api/hoops (cached on the server).
export type Story = { id: string; title: string; summary: string; url: string; source: string; image?: string; at: string; tag: 'NBA' | 'Europe' | 'World' };
export type Team = { abbr: string; name: string; logo?: string; score?: number; winner?: boolean; record?: string };
export type Game = { id: string; state: 'pre' | 'in' | 'post'; status: string; start: string; home: Team; away: Team; url?: string };
export type Scores = { yesterday: { day: string; games: Game[] }; today: { day: string; games: Game[] }; live: boolean };

async function getJson<T>(kind: string): Promise<T> {
  const r = await fetch(`/api/hoops?kind=${kind}`);
  if (!r.ok) throw new Error('Could not load basketball news right now.');
  return r.json() as Promise<T>;
}
export const loadNews = () => getJson<{ stories: Story[] }>('news').then((j) => j.stories ?? []);
export const loadScores = () => getJson<Scores>('scores');

/** "Last night" for someone in the UAE: the most recent US day that has finished games. */
export function lastNight(s?: Scores): Game[] {
  if (!s) return [];
  const t = s.today.games.filter((g) => g.state === 'post');
  return t.length >= Math.max(1, s.today.games.length) ? t : s.yesterday.games.filter((g) => g.state === 'post');
}
export const liveGames = (s?: Scores) => (s ? [...s.yesterday.games, ...s.today.games].filter((g) => g.state === 'in') : []);
export const upcoming = (s?: Scores) => (s ? s.today.games.filter((g) => g.state === 'pre') : []);

/** Tip-off time in the viewer's own time zone (UAE users see Dubai time). */
export const tipoff = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
