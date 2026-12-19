import { useEffect, useState } from 'react';
import { COURTS, RUNS } from '../data/mock';
import type { Court, Run } from '../data/types';
import { supabase } from './supabase';

type Source = 'demo' | 'live';

/** Courts from Supabase when configured and non-empty, demo courts otherwise. */
export function useCourts(): { courts: Court[]; source: Source } {
  const [state, setState] = useState<{ courts: Court[]; source: Source }>({ courts: COURTS, source: 'demo' });
  useEffect(() => {
    if (!supabase) return;
    supabase.from('courts').select('*').then(({ data, error }) => {
      if (error || !data?.length) return;
      setState({
        source: 'live',
        courts: data.map((r) => ({
          id: r.id, name: r.name, area: r.area ?? '', emirate: r.emirate, lat: r.lat, lng: r.lng,
          // place live courts on the stylized fallback map from their coordinates
          x: ((r.lng - 51.5) / (56.5 - 51.5)) * 400, y: ((26.1 - r.lat) / (26.1 - 22.6)) * 300,
          indoor: !!r.indoor, surface: r.surface ?? '', kingId: r.king_player_id ?? undefined, defenses: r.king_defenses ?? 0,
          liveRun: false, hoopers: 0,
        })),
      });
    });
  }, []);
  return state;
}

export function useRuns(): Run[] {
  // With a backend connected, show real runs only (an empty list is honest); demo runs are for the no-backend preview.
  const [runs, setRuns] = useState<Run[]>(supabase ? [] : RUNS);
  useEffect(() => {
    if (!supabase) return;
    supabase.from('runs').select('*').gte('starts_at', new Date().toISOString()).order('starts_at').then(({ data, error }) => {
      if (error) { setRuns(RUNS); return; }
      setRuns((data ?? []).map((r) => {
        const mins = Math.round((new Date(r.starts_at).getTime() - Date.now()) / 60000);
        return { id: r.id, courtId: r.court_id, host: 'Host', hostId: r.host_id, when: new Date(r.starts_at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }), startsInMin: mins, format: r.format, level: r.level ?? 'Open', spots: r.spots ?? 10, filled: 0, minRating: r.min_rating ?? undefined, fee: r.fee_aed ?? undefined };
      }));
    });
  }, []);
  return runs;
}
