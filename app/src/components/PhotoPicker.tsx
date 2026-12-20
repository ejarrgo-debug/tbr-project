import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { setPhoto } from '../lib/api';
import { invalidate } from '../lib/query';
import { useMe } from '../lib/me';
import { useApp } from '../lib/store';
import { Avatar } from './ui';

/* Your own avatar with a camera button: tap to pick a photo from the phone or camera. */
export function PhotoPicker({ name, src, size, ring, target }: { name: string; src?: string; size: number; ring?: boolean; target: { kind: 'player' | 'coach' | 'academy'; id: string } }) {
  const { userId } = useMe();
  const toast = useApp((x) => x.toast);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<string | undefined>(undefined);
  const shown = local ?? src;
  async function pick(file: File | null) {
    if (!userId) return;
    setBusy(true);
    try {
      const url = await setPhoto(userId, target, file);
      setLocal(url ?? '');
      invalidate(); await useMe.getState().reload();
      toast(file ? 'Photo updated' : 'Photo removed');
    } catch (e) { toast((e as Error).message); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  }
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <Avatar name={name} src={shown || undefined} size={size} ring={ring} />
      <button type="button" className="icon-btn" disabled={busy} aria-label={shown ? 'Change photo' : 'Add photo'} onClick={(e) => { e.stopPropagation(); input.current?.click(); }}
        style={{ position: 'absolute', insetInlineEnd: -6, bottom: -6, width: 34, height: 34, minWidth: 34, background: 'var(--blade)', color: '#fff', borderRadius: '50%', border: '2px solid var(--void)' }}>
        <Camera size={16} aria-hidden="true" />
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0] ?? null)} />
    </div>
  );
}
