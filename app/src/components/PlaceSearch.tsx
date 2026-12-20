import { useEffect, useId, useRef, useState } from 'react';
import { Building, Loader2, MapPin, Search, X } from 'lucide-react';
import type { Court } from '../data/types';
import { searchPlaces, type Place } from '../lib/places';

export type PlacePick = { type: 'court'; court: Court } | { type: 'place'; place: Place };

/* Search box for the map: matches TBR courts first, then real places in the UAE. */
export function PlaceSearch({ courts = [], onPick, placeholder = 'Search a court, area or place', autoFocus = false, onlyPlaces = false }: { courts?: Court[]; onPick: (p: PlacePick) => void; placeholder?: string; autoFocus?: boolean; onlyPlaces?: boolean }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [active, setActive] = useState(0);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);

  const t = q.trim().toLowerCase();
  const courtHits = onlyPlaces || t.length < 2 ? [] : courts.filter((c) => `${c.name} ${c.area} ${c.emirate}`.toLowerCase().includes(t)).slice(0, 4);
  const items: PlacePick[] = [...courtHits.map((court) => ({ type: 'court' as const, court })), ...places.map((place) => ({ type: 'place' as const, place }))];

  useEffect(() => {
    setErr('');
    if (q.trim().length < 3) { setPlaces([]); setBusy(false); return; }
    setBusy(true);
    const id = setTimeout(() => {
      searchPlaces(q).then((r) => { setPlaces(r); setBusy(false); setActive(0); }).catch((e: Error) => { if (e.name !== 'AbortError') { setErr(e.message); setBusy(false); } });
    }, 350);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close);
  }, []);

  const choose = (p: PlacePick) => { onPick(p); setOpen(false); setQ(p.type === 'court' ? p.court.name : p.place.name); };
  const showList = open && q.trim().length >= 2;

  return (
    <div ref={box} className="place-search" onKeyDown={(e) => {
      if (!showList || !items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + items.length) % items.length); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(items[active]); }
      else if (e.key === 'Escape') setOpen(false);
    }}>
      <div className="place-input">
        <Search size={16} aria-hidden="true" />
        <input className="input" type="text" enterKeyHint="search" autoComplete="off" role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list" aria-label={placeholder}
          placeholder={placeholder} value={q} autoFocus={autoFocus} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
        {busy ? <Loader2 size={16} className="spin" aria-label="Searching" /> : q && <button type="button" className="place-clear" aria-label="Clear search" onClick={() => { setQ(''); setPlaces([]); }}><X size={16} /></button>}
      </div>
      {showList && (
        <ul id={listId} role="listbox" className="place-list">
          {items.map((it, i) => (
            <li key={it.type === 'court' ? `c${it.court.id}` : `p${it.place.id}`} role="option" aria-selected={i === active}>
              <button type="button" className={`place-opt${i === active ? ' on' : ''}`} onMouseEnter={() => setActive(i)} onClick={() => choose(it)}>
                {it.type === 'court' ? <MapPin size={16} className="blade-c" aria-hidden="true" /> : <Building size={16} className="muted" aria-hidden="true" />}
                <span style={{ minWidth: 0, flex: 1 }}>
                  <strong className="ellipsis" style={{ display: 'block' }}>{it.type === 'court' ? it.court.name : it.place.name}</strong>
                  <span className="muted ellipsis" style={{ display: 'block', fontSize: '.78rem' }}>
                    {it.type === 'court' ? `TBR court · ${[it.court.area, it.court.emirate].filter(Boolean).join(', ')}` : [it.place.kind, it.place.area || it.place.emirate].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!busy && !items.length && q.trim().length >= 3 && !err && <li className="muted place-empty">No places found. Try a nearby landmark, mall or area name.</li>}
          {q.trim().length < 3 && !courtHits.length && <li className="muted place-empty">Keep typing…</li>}
          {err && <li className="err place-empty" role="alert">{err}</li>}
        </ul>
      )}
    </div>
  );
}
