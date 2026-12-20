// Support and account-deletion forms post here (no sign-in needed). Saves to the owner's inbox.
export const config = { runtime: 'edge' };

declare const process: { env: Record<string, string | undefined> };
const KINDS = ['help', 'delete_account', 'privacy', 'other'];

export default async function handler(req: Request): Promise<Response> {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (req.method !== 'POST') return json({ error: 'Use the form on the support page.' }, 405);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: 'Something went wrong. Try again.' }, 400); }
  if (typeof b.website === 'string' && b.website) return json({ ok: true }); // bots fill the hidden field
  const kind = KINDS.includes(String(b.kind)) ? String(b.kind) : 'help';
  const name = String(b.name ?? '').trim().slice(0, 80);
  const email = String(b.email ?? '').trim().slice(0, 120);
  const message = String(b.message ?? '').trim().slice(0, 2000);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Enter a valid email so we can reply.' }, 400);
  if (message.length < 3) return json({ error: 'Write a short message.' }, 400);
  const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return json({ error: 'Support is not set up yet.' }, 500);
  const r = await fetch(`${url}/rest/v1/support_requests`, {
    method: 'POST',
    headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify({ kind, name: name || null, email, message }),
  });
  if (!r.ok) return json({ error: 'Could not send right now. Try again in a moment.' }, 502);
  return json({ ok: true });
}
