import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl(workerUrl);
import { LocateFixed } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Court } from '../data/types';
import { env } from '../lib/integrations';

/**
 * Real, free map of UAE courts: MapLibre GL + OpenFreeMap tiles (OpenStreetMap data).
 * No account, no API key, no usage limits. Change the look with VITE_MAP_STYLE.
 * Calls onFail if the tiles can't load (offline, or a sandbox that blocks them),
 * so the screen can fall back to the stylized map.
 */
export function RealCourtMap({ courts, selected, onSelect, onFail, myId, liveCourtIds, picking, picked, onPick, focus, overlay }: { focus?: { lat: number; lng: number; zoom?: number; k: number } | null; overlay?: ReactNode; courts: Court[]; selected: string | null; onSelect: (id: string) => void; onFail: () => void; myId?: string[]; liveCourtIds?: string[]; picking?: boolean; picked?: { lat: number; lng: number } | null; onPick?: (ll: { lat: number; lng: number }) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<Map<string, { m: maplibregl.Marker; el: HTMLButtonElement }>>(new Map());
  const [busy, setBusy] = useState(false);
  const failRef = useRef(onFail);
  failRef.current = onFail;
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const pickingRef = useRef(picking);
  pickingRef.current = picking;
  const pickMarker = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    if (!box.current) return;
    let loaded = false;
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: box.current, style: env.mapStyle, center: [55.1, 24.9], zoom: 6.6,
        attributionControl: { compact: true }, cooperativeGestures: false, dragRotate: false, pitchWithRotate: false,
      });
    } catch { failRef.current(); return; }
    map.current = m;
    m.touchZoomRotate.disableRotation();
    m.on('load', () => { loaded = true; });
    m.on('click', (e) => { if (pickingRef.current) pickRef.current?.({ lat: +e.lngLat.lat.toFixed(6), lng: +e.lngLat.lng.toFixed(6) }); });
    m.on('error', () => { if (!loaded) failRef.current(); });
    const t = setTimeout(() => { if (!loaded) failRef.current(); }, 9000);
    return () => { clearTimeout(t); m.remove(); map.current = null; markers.current.clear(); };
  }, []);

  // markers
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const c of courts) {
      seen.add(c.id);
      let rec = markers.current.get(c.id);
      if (!rec) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'court-pin';
        el.setAttribute('aria-label', `${c.name}, ${c.area}`);
        el.addEventListener('click', (e) => { e.stopPropagation(); selectRef.current(c.id); });
        rec = { m: new maplibregl.Marker({ element: el }).setLngLat([c.lng, c.lat]).addTo(m), el };
        markers.current.set(c.id, rec);
      }
      rec.el.dataset.kind = c.kingId && myId?.includes(c.kingId) ? 'mine' : liveCourtIds?.includes(c.id) ? 'live' : 'court';
      rec.el.dataset.on = String(c.id === selected);
      rec.el.setAttribute('aria-pressed', String(c.id === selected));
    }
    for (const [id, rec] of markers.current) if (!seen.has(id)) { rec.m.remove(); markers.current.delete(id); }
  }, [courts, selected, myId, liveCourtIds]);

  // the temporary pin while adding a court
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (picked) {
      if (!pickMarker.current) { const el = document.createElement('div'); el.className = 'court-pin'; el.dataset.kind = 'live'; el.dataset.on = 'true'; pickMarker.current = new maplibregl.Marker({ element: el }).setLngLat([picked.lng, picked.lat]).addTo(m); }
      else pickMarker.current.setLngLat([picked.lng, picked.lat]);
    } else { pickMarker.current?.remove(); pickMarker.current = null; }
  }, [picked]);

  // fly to a searched place
  useEffect(() => {
    const m = map.current;
    if (!m || !focus) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    m.flyTo({ center: [focus.lng, focus.lat], zoom: focus.zoom ?? 15.5, speed: 1.6, essential: !reduce, animate: !reduce });
  }, [focus?.k]); // eslint-disable-line react-hooks/exhaustive-deps

  // fly to the selected court
  useEffect(() => {
    const m = map.current, c = courts.find((x) => x.id === selected);
    if (!m || !c) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    m.flyTo({ center: [c.lng, c.lat], zoom: Math.max(m.getZoom(), 11.5), speed: 1.4, essential: !reduce, animate: !reduce });
  }, [selected, courts]);

  return (
    <div style={{ position: 'relative', height: 'clamp(320px, 52vh, 520px)' }}>
      <div ref={box} style={{ position: 'absolute', inset: 0, cursor: picking ? 'crosshair' : undefined }} role="region" aria-label="Map of courts across the UAE" />
      {overlay && <div className="map-search">{overlay}</div>}
      <button className="btn btn-ghost btn-sm map-near" style={{ position: 'absolute', insetInlineEnd: 12, top: 12, zIndex: 2 }} disabled={busy}
        onClick={() => {
          if (!navigator.geolocation || !map.current) return;
          setBusy(true);
          navigator.geolocation.getCurrentPosition((p) => { map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 13 }); setBusy(false); }, () => setBusy(false), { timeout: 8000 });
        }}>
        <LocateFixed size={15} aria-hidden="true" />{busy ? 'Locating…' : 'Near me'}
      </button>
    </div>
  );
}
