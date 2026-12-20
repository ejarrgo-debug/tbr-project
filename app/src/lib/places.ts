import type { Emirate } from '../data/types';

/* Free place search (OpenStreetMap data through Photon, no key, no account).
   Only searches inside the UAE and returns real places with their location. */
export type Place = { id: string; name: string; area: string; emirate?: Emirate; lat: number; lng: number; kind: string };

const UAE_BBOX = '51.5,22.6,56.4,26.1';
const EMIRATES: Record<string, Emirate> = {
  'abu dhabi': 'Abu Dhabi', 'dubai': 'Dubai', 'sharjah': 'Sharjah', 'ajman': 'Ajman', 'umm al quwain': 'Umm Al Quwain', 'umm al-quwain': 'Umm Al Quwain',
  'ras al khaimah': 'Ras Al Khaimah', 'ras al-khaimah': 'Ras Al Khaimah', 'fujairah': 'Fujairah', 'al fujairah': 'Fujairah',
};
const KIND: Record<string, string> = {
  pitch: 'Sports court', sports_centre: 'Sports centre', stadium: 'Stadium', park: 'Park', fitness_centre: 'Gym', school: 'School', university: 'University', college: 'College',
  mall: 'Mall', club: 'Club', community_centre: 'Community centre', neighbourhood: 'Area', suburb: 'Area', quarter: 'Area', city: 'City', town: 'Town', village: 'Village', residential: 'Community', hotel: 'Hotel',
};
function emirateOf(p: Record<string, string | undefined>): Emirate | undefined {
  const city = (p.city ?? p.county ?? '').toLowerCase();
  if (city.includes('al ain')) return 'Al Ain';
  const s = (p.state ?? '').toLowerCase().replace(/^emirate of /, '').replace(/ emirate$/, '').trim();
  return EMIRATES[s] ?? EMIRATES[city];
}

let ctrl: AbortController | null = null;
export async function searchPlaces(q: string, near?: { lat: number; lng: number }): Promise<Place[]> {
  const text = q.trim();
  if (text.length < 3) return [];
  ctrl?.abort(); ctrl = new AbortController();
  const u = new URL('https://photon.komoot.io/api/');
  u.searchParams.set('q', text); u.searchParams.set('limit', '8'); u.searchParams.set('lang', 'en'); u.searchParams.set('bbox', UAE_BBOX);
  if (near) { u.searchParams.set('lat', String(near.lat)); u.searchParams.set('lon', String(near.lng)); }
  const r = await fetch(u, { signal: ctrl.signal });
  if (!r.ok) throw new Error('Place search is busy. Try again in a moment.');
  const j = await r.json() as { features: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[] };
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of j.features ?? []) {
    const p = f.properties; if (p.countrycode && p.countrycode !== 'AE') continue;
    if (p.osm_value === 'bus_stop' || p.osm_key === 'highway') continue; // roads and bus stops are not courts
    const name = p.name ?? p.street; if (!name) continue;
    const [lng, lat] = f.geometry.coordinates;
    const area = [p.district ?? p.locality ?? p.suburb, p.city ?? p.county].filter((x, i, a) => x && a.indexOf(x) === i && x !== name).join(', ');
    const key = `${name}|${area}`; if (seen.has(key)) continue; seen.add(key);
    out.push({ id: `${p.osm_type}${p.osm_id}`, name, area, emirate: emirateOf(p), lat: +lat.toFixed(6), lng: +lng.toFixed(6), kind: KIND[p.osm_value ?? ''] ?? 'Place' });
  }
  return out.slice(0, 6);
}
