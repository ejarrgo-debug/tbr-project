/**
 * TBR Rating — Elo-style, opponent-strength adjusted (like chess).
 * Separate ladders for 1v1 and 5v5. K shrinks as a player's record grows,
 * so new players find their level fast and veterans move slowly.
 * Margin of victory adds a small, capped bonus so blowouts mean something
 * without letting anyone farm weak opponents.
 */
export type Tier = { name: string; min: number; color: string };

export const TIERS: Tier[] = [
  { name: 'Prospect', min: 0, color: '#9a9ba5' },
  { name: 'Contender', min: 1200, color: '#c4c5cc' },
  { name: 'Challenger', min: 1400, color: '#e9e9ee' },
  { name: 'Elite', min: 1600, color: '#e8c46a' },
  { name: 'Legend', min: 1800, color: '#ff3b4b' },
];

export function tierOf(rating: number): Tier {
  let t = TIERS[0];
  for (const tier of TIERS) if (rating >= tier.min) t = tier;
  return t;
}

export function nextTier(rating: number): Tier | null {
  return TIERS.find((t) => t.min > rating) ?? null;
}

export function expected(a: number, b: number) {
  return 1 / (1 + Math.pow(10, (b - a) / 400));
}

export function kFactor(games: number) {
  if (games < 10) return 40;
  if (games < 40) return 28;
  return 18;
}

/** Rating change for player A after a game against B. */
export function delta(a: number, b: number, won: boolean, games: number, margin = 0) {
  const k = kFactor(games);
  const mov = won ? Math.min(1.25, 1 + Math.log10(1 + Math.max(0, margin)) * 0.2) : 1;
  return Math.round(k * mov * ((won ? 1 : 0) - expected(a, b)));
}

/** Preview of what's at stake before a challenge is accepted. */
export function stakes(a: number, b: number, games: number) {
  return { win: delta(a, b, true, games, 3), loss: delta(a, b, false, games), odds: expected(a, b) };
}
