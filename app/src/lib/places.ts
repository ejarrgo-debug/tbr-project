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
type FC = { features: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[] };
async function getJson(u: string, signal: AbortSignal): Promise<FC | null> {
  try { const r = await fetch(u, { signal }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j?.features) ? j : null; }
  catch (e) { if ((e as Error).name === 'AbortError') throw e; return null; }
}
export async function searchPlaces(q: string, near?: { lat: number; lng: number }): Promise<Place[]> {
  const text = q.trim();
  if (text.length < 3) return [];
  ctrl?.abort(); ctrl = new AbortController();
  const p = new URLSearchParams({ q: text });
  if (near) { p.set('lat', String(near.lat)); p.set('lon', String(near.lng)); }
  // 1) our own server (never blocked)  2) Photon direct  3) Nominatim direct
  let j = await getJson(`/api/places?${p}`, ctrl.signal);
  if (!j) j = await getJson(`https://photon.komoot.io/api/?${p}&limit=8&lang=en&bbox=${UAE_BBOX}`, ctrl.signal);
  if (!j) {
    const n = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q: text, format: 'jsonv2', addressdetails: '1', countrycodes: 'ae', limit: '8', 'accept-language': 'en' })}`, { signal: ctrl.signal }).then((r) => r.ok ? r.json() : null).catch((e) => { if (e.name === 'AbortError') throw e; return null; });
    if (n) j = { features: (n as { lat: string; lon: string; osm_type: string; osm_id: number; name?: string; display_name: string; category?: string; type?: string; address?: Record<string, string> }[]).map((x) => ({
      geometry: { coordinates: [Number(x.lon), Number(x.lat)] as [number, number] },
      properties: { osm_type: x.osm_type?.[0]?.toUpperCase(), osm_id: String(x.osm_id), osm_key: x.category, osm_value: x.type, name: x.name || x.display_name.split(',')[0], district: x.address?.suburb ?? x.address?.neighbourhood, city: x.address?.city ?? x.address?.town, state: x.address?.state, countrycode: 'AE' },
    })) };
  }
  if (!j) throw new Error('Place search is busy. Try again in a moment.');
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of j.features) {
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
