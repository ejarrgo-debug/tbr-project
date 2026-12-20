/** Turn a pasted video link into something the Scene can show. Hosting is the other site's job, so it costs us nothing. */
export type Embed = { kind: 'iframe'; src: string; vertical: boolean } | { kind: 'card'; site: string; url: string };

const ID = /^[A-Za-z0-9_-]{11}$/;

export function parseVideoLink(raw: string): Embed | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const h = u.hostname.replace(/^(www\.|m\.)/, '');
  if (h === 'youtu.be') { const id = u.pathname.slice(1, 12); return ID.test(id) ? { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`, vertical: false } : null; }
  if (h === 'youtube.com') {
    const shorts = u.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{11})/);
    if (shorts) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${shorts[1]}?rel=0&playsinline=1`, vertical: true };
    const id = u.searchParams.get('v') ?? u.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})/)?.[1] ?? '';
    return ID.test(id) ? { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`, vertical: false } : null;
  }
  if (h === 'vimeo.com') { const id = u.pathname.match(/^\/(\d+)/)?.[1]; return id ? { kind: 'iframe', src: `https://player.vimeo.com/video/${id}`, vertical: false } : null; }
  if (h === 'instagram.com') return { kind: 'card', site: 'Instagram', url: u.toString() };
  if (h === 'tiktok.com' || h.endsWith('.tiktok.com')) return { kind: 'card', site: 'TikTok', url: u.toString() };
  return null;
}

export const LINK_HELP = 'YouTube, Vimeo, Instagram or TikTok';
