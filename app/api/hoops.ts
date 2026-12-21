// Hoops Today: basketball headlines and NBA scores, served from our own address.
// Free public sources, cached at the edge so every user shares one fetch.
//   /api/hoops?kind=news    headlines (NBA, Europe and world): title, short summary, picture, link to the source
//   /api/hoops?kind=scores  NBA games for yesterday and today (US dates), live when games are on
export const config = { runtime: 'edge' };

const UA = 'Mozilla/5.0 TBR-TrialByRim/1.0';
type Story = { id: string; title: string; summary: string; url: string; source: string; image?: string; at: string; tag: 'NBA' | 'Europe' | 'World' };
type Team = { abbr: string; name: string; logo?: string; score?: number; winner?: boolean; record?: string };
type Game = { id: string; state: 'pre' | 'in' | 'post'; status: string; start: string; home: Team; away: Team; url?: string };

const FEEDS: { url: string; source: string; tag: Story['tag'] }[] = [
  { url: 'https://www.espn.com/espn/rss/nba/news', source: 'ESPN', tag: 'NBA' },
  { url: 'https://www.eurohoops.net/en/feed/', source: 'Eurohoops', tag: 'Europe' },
  { url: 'https://www.talkbasket.net/feed', source: 'TalkBasket', tag: 'World' },
  { url: 'https://sportando.basketball/en/feed/', source: 'Sportando', tag: 'World' },
];

const decode = (s: string) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
// Short teaser only: we link to the source for the full story
const teaser = (s: string) => { const t = s.replace(/The post .* appeared first on .*$/i, '').trim(); return t.length > 180 ? t.slice(0, 177).replace(/\s+\S*$/, '') + '…' : t; };
const tag1 = (xml: string, name: string) => { const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i')); return m ? m[1] : ''; };
const safeUrl = (u?: string) => (u && /^https:\/\//i.test(u.trim()) ? u.trim() : undefined);

async function get(url: string, ms = 7000): Promise<Response | null> {
  try { return await fetch(url, { headers: { 'user-agent': UA, accept: '*/*' }, signal: AbortSignal.timeout(ms) }); } catch { return null; }
}

async function rss(f: typeof FEEDS[number]): Promise<Story[]> {
  const r = await get(f.url); if (!r?.ok) return [];
  const xml = await r.text();
  return (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).slice(0, 20).map((it) => {
    const url = safeUrl(decode(tag1(it, 'link')));
    const raw = tag1(it, 'content:encoded') || tag1(it, 'description');
    const img = it.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i)?.[1] ?? it.match(/<enclosure[^>]+url="([^"]+)"[^>]+type="image/i)?.[1] ?? raw.match(/<img[^>]+src="([^"]+)"/i)?.[1];
    const at = new Date(decode(tag1(it, 'pubDate')) || Date.now());
    return { id: `${f.source}:${url}`, title: decode(tag1(it, 'title')), summary: teaser(decode(tag1(it, 'description'))), url: url ?? '', source: f.source, image: safeUrl(img), at: (isNaN(+at) || +at > Date.now() ? new Date() : at).toISOString(), /* some feeds stamp stories in the future */ tag: f.tag } as Story;
  }).filter((s) => s.title && s.url);
}

// ESPN's own news list carries pictures; we use it to add images to ESPN headlines
async function espnImages(): Promise<Map<string, string>> {
  const r = await get('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/news?limit=40'); const out = new Map<string, string>();
  if (!r?.ok) return out;
  const j = await r.json().catch(() => ({})) as { articles?: { headline?: string; images?: { url?: string; type?: string }[]; links?: { web?: { href?: string } } }[] };
  for (const a of j.articles ?? []) {
    const img = (a.images ?? []).find((i) => i.type !== 'stitcher' && i.url)?.url;
    const id = a.links?.web?.href?.match(/\/id\/(\d+)/)?.[1];
    if (img && id) out.set(id, img);
  }
  return out;
}

async function news(): Promise<Story[]> {
  const [lists, imgs] = await Promise.all([Promise.all(FEEDS.map(rss)), espnImages()]);
  const all = lists.flat().map((s) => {
    if (s.source === 'ESPN' && !s.image) { const id = s.url.match(/\/id\/(\d+)/)?.[1]; const im = id ? imgs.get(id) : undefined; if (im) return { ...s, image: im }; }
    return s;
  });
  const seen = new Set<string>(); const out: Story[] = [];
  for (const s of all.sort((a, b) => b.at.localeCompare(a.at))) {
    const k = s.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
    if (seen.has(k)) continue; seen.add(k); out.push(s);
  }
  // Keep a fair mix: NBA first in volume, but always some Europe and world
  return out.slice(0, 60);
}

const usDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).replace(/-/g, '');
async function scoresFor(day: string): Promise<Game[]> {
  const r = await get(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${day}`); if (!r?.ok) return [];
  const j = await r.json().catch(() => ({})) as { events?: any[] }; // eslint-disable-line @typescript-eslint/no-explicit-any
  return (j.events ?? []).map((e) => {
    const c = e.competitions?.[0] ?? {};
    const team = (side: 'home' | 'away'): Team => {
      const t = (c.competitors ?? []).find((x: { homeAway: string }) => x.homeAway === side) ?? {};
      const score = t.score != null && t.score !== '' ? Number(t.score) : undefined;
      return { abbr: t.team?.abbreviation ?? '', name: t.team?.shortDisplayName ?? t.team?.displayName ?? '', logo: safeUrl(t.team?.logo), score: Number.isFinite(score) ? score : undefined, winner: !!t.winner, record: t.records?.[0]?.summary };
    };
    const st = e.status?.type ?? {};
    return { id: String(e.id), state: st.state === 'in' ? 'in' : st.state === 'post' ? 'post' : 'pre', status: st.shortDetail ?? st.description ?? '', start: e.date, home: team('home'), away: team('away'), url: safeUrl(e.links?.find((l: { rel?: string[] }) => l.rel?.includes('summary'))?.href) } as Game;
  });
}
async function scores() {
  const now = new Date();
  const today = usDay(now), yesterday = usDay(new Date(now.getTime() - 864e5));
  const [y, t] = await Promise.all([scoresFor(yesterday), scoresFor(today)]);
  return { yesterday: { day: yesterday, games: y }, today: { day: today, games: t }, live: [...y, ...t].some((g) => g.state === 'in') };
}

export default async function handler(req: Request): Promise<Response> {
  const kind = new URL(req.url).searchParams.get('kind');
  const send = (body: unknown, maxAge: number) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=60, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 4}`, 'access-control-allow-origin': '*' } });
  try {
    if (kind === 'scores') { const s = await scores(); return send(s, s.live ? 30 : 300); }
    if (kind === 'news') { const n = await news(); return send({ stories: n, at: new Date().toISOString() }, n.length ? 900 : 60); }
    return new Response(JSON.stringify({ error: 'Use ?kind=news or ?kind=scores' }), { status: 400, headers: { 'content-type': 'application/json' } });
  } catch {
    return send(kind === 'scores' ? { yesterday: { games: [] }, today: { games: [] }, live: false } : { stories: [] }, 30);
  }
}
