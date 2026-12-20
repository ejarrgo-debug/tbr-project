// Free place search for the map, served from our own domain so browsers and
// blockers never refuse it. Asks Photon (OpenStreetMap) first, then Nominatim.
export const config = { runtime: 'edge' };

const BBOX = '51.5,22.6,56.4,26.1';
const UA = 'TBR-TrialByRim/1.0 (https://tbrprojecttttapp.vercel.app)';

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 80);
  const lat = url.searchParams.get('lat'), lon = url.searchParams.get('lon');
  const json = (body: unknown, status = 200, cache = 'public, s-maxage=86400, stale-while-revalidate=604800') =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache } });
  if (q.length < 3) return json({ type: 'FeatureCollection', features: [] });

  try {
    const u = new URL('https://photon.komoot.io/api/');
    u.searchParams.set('q', q); u.searchParams.set('limit', '8'); u.searchParams.set('lang', 'en'); u.searchParams.set('bbox', BBOX);
    if (lat && lon) { u.searchParams.set('lat', lat); u.searchParams.set('lon', lon); }
    const r = await fetch(u, { headers: { 'user-agent': UA } });
    if (r.ok) return json(await r.json());
  } catch { /* try the next source */ }

  try {
    const u = new URL('https://nominatim.openstreetmap.org/search');
    u.searchParams.set('q', q); u.searchParams.set('format', 'jsonv2'); u.searchParams.set('addressdetails', '1');
    u.searchParams.set('countrycodes', 'ae'); u.searchParams.set('limit', '8'); u.searchParams.set('accept-language', 'en');
    const r = await fetch(u, { headers: { 'user-agent': UA } });
    if (r.ok) return json(nominatimToPhoton(await r.json()));
  } catch { /* fall through */ }

  return json({ error: 'Place search is busy. Try again in a moment.' }, 502, 'no-store');
}

type N = { osm_type: string; osm_id: number; lat: string; lon: string; name?: string; display_name: string; category?: string; type?: string; address?: Record<string, string> };
function nominatimToPhoton(rows: N[]) {
  return {
    type: 'FeatureCollection',
    features: rows.map((n) => {
      const a = n.address ?? {};
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [Number(n.lon), Number(n.lat)] },
        properties: {
          osm_type: n.osm_type?.[0]?.toUpperCase(), osm_id: n.osm_id, osm_key: n.category, osm_value: n.type,
          name: n.name || n.display_name.split(',')[0], district: a.suburb ?? a.neighbourhood ?? a.quarter, city: a.city ?? a.town ?? a.village,
          state: a.state, countrycode: (a.country_code ?? 'ae').toUpperCase(),
        },
      };
    }),
  };
}
