import { useState, type FormEvent, type ReactNode } from 'react';
import { AGE_GROUPS, COACH_SPECIALTIES, FACILITIES, LANGUAGES, NATIONALITIES, POSITIONS, VIBE_TAGS, emirates } from '../data/content';
import type { Academy, Coach } from '../data/types';
import { createPlayer, friendly, saveAcademy, saveCoach, updateProfile } from '../lib/api';
import { useMe } from '../lib/me';

/* ---------- small field kit ---------- */
export function Field({ label, id, hint, error, children }: { label: string; id: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="muted" style={{ fontSize: '.76rem' }}>{hint}</span>}
      {error && <span className="err" role="alert">{error}</span>}
    </div>
  );
}
export const Text = ({ id, label, value, set, ...rest }: { id: string; label: string; value: string; set: (v: string) => void; hint?: string; error?: string; type?: string; required?: boolean; placeholder?: string; maxLength?: number; autoComplete?: string; min?: string; max?: string; inputMode?: 'numeric' | 'decimal' | 'text' }) => (
  <Field label={label} id={id} hint={rest.hint} error={rest.error}>
    <input id={id} className="input" value={value} onChange={(e) => set(e.target.value)} type={rest.type ?? 'text'} required={rest.required} placeholder={rest.placeholder} maxLength={rest.maxLength} autoComplete={rest.autoComplete} min={rest.min} max={rest.max} inputMode={rest.inputMode} />
  </Field>
);
export const Pick = ({ id, label, value, set, options, hint, placeholder, required }: { id: string; label: string; value: string; set: (v: string) => void; options: string[]; hint?: string; placeholder?: string; required?: boolean }) => (
  <Field label={label} id={id} hint={hint}>
    <select id={id} className="input" value={value} onChange={(e) => set(e.target.value)} required={required}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  </Field>
);
export const Area = ({ id, label, value, set, hint, maxLength = 400, placeholder }: { id: string; label: string; value: string; set: (v: string) => void; hint?: string; maxLength?: number; placeholder?: string }) => (
  <Field label={label} id={id} hint={hint}><textarea id={id} className="input" value={value} onChange={(e) => set(e.target.value)} maxLength={maxLength} placeholder={placeholder} /></Field>
);
export function Chips({ label, options, value, set, max }: { label: string; options: string[]; value: string[]; set: (v: string[]) => void; max?: number }) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--chrome-2)' }}>{label}</span>
      <div className="chips" style={{ flexWrap: 'wrap' }}>
        {options.map((o) => {
          const on = value.includes(o);
          return <button type="button" key={o} className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => set(on ? value.filter((x) => x !== o) : max && value.length >= max ? value : [...value, o])}>{o}</button>;
        })}
      </div>
    </div>
  );
}
const num = (s: string) => (s.trim() === '' ? undefined : Number(s));
export const ageOf = (iso: string) => { const d = new Date(iso); if (isNaN(+d)) return NaN; const n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };

/* ---------- Player (own passport, or a child for a parent) ---------- */
export function PlayerForm({ guardian = false, onDone, submitLabel }: { guardian?: boolean; onDone: (id: string) => void; submitLabel?: string }) {
  const { userId, profile, reload } = useMe();
  const [f, setF] = useState({ name: guardian ? '' : profile?.displayName ?? '', birth: '', position: '', height: '', emirate: '', nationality: '', school: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const age = ageOf(f.birth);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    if (!f.name.trim()) return setErr('Enter a name.');
    if (isNaN(age) || age < 5 || age > 70) return setErr('Enter a valid date of birth.');
    if (!guardian && age < 13) return setErr('Players under 13 need a parent to set up the account. Go back and choose Parent.');
    if (!f.emirate) return setErr('Pick the emirate you play in.');
    const h = num(f.height); if (h !== undefined && (h < 100 || h > 240)) return setErr('Height should be between 100 and 240 cm.');
    setBusy(true);
    try { const id = await createPlayer({ fullName: f.name, birthDate: f.birth, position: f.position, heightCm: h, emirate: f.emirate, nationality: f.nationality, school: f.school, guardian, userId: userId! }); await reload(); onDone(id); }
    catch (x) { setErr(friendly((x as Error).message)); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="col" style={{ gap: 14 }} noValidate>
      <Text id="pf-name" label={guardian ? "Child's full name" : 'Full name'} value={f.name} set={set('name')} required autoComplete="name" maxLength={60} />
      <Text id="pf-dob" label="Date of birth" type="date" value={f.birth} set={set('birth')} required max={new Date().toISOString().slice(0, 10)} hint="Only the birth year is ever shown on a Passport." />
      <div className="grid g2" style={{ gap: 12 }}>
        <Pick id="pf-pos" label="Position" value={f.position} set={set('position')} options={[...POSITIONS]} placeholder="Not sure yet" />
        <Text id="pf-h" label="Height (cm)" value={f.height} set={set('height')} inputMode="numeric" placeholder="e.g. 178" />
      </div>
      <div className="grid g2" style={{ gap: 12 }}>
        <Pick id="pf-em" label="Emirate" value={f.emirate} set={set('emirate')} options={emirates} placeholder="Choose" required />
        <Pick id="pf-nat" label="Nationality" value={f.nationality} set={set('nationality')} options={NATIONALITIES} placeholder="Choose" />
      </div>
      <Text id="pf-sch" label="School (optional)" value={f.school} set={set('school')} maxLength={80} />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-blade btn-block" disabled={busy} type="submit">{busy ? 'Creating…' : submitLabel ?? (guardian ? 'Create child Passport' : 'Create my Passport')}</button>
    </form>
  );
}

/* ---------- Coach ---------- */
export function CoachForm({ existing, onDone }: { existing?: Coach; onDone: () => void }) {
  const { userId, profile, reload } = useMe();
  const [f, setF] = useState({ name: existing?.name ?? profile?.displayName ?? '', emirate: existing?.emirate ?? '', rate: existing ? String(existing.rate) : '', years: existing?.years ? String(existing.years) : '', headline: existing?.headline ?? '', bio: existing?.bio ?? '', certs: existing?.certs.join(', ') ?? '' });
  const [spec, setSpec] = useState<string[]>(existing?.specialty ?? []); const [lang, setLang] = useState<string[]>(existing?.languages ?? ['English']);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    if (!f.name.trim()) return setErr('Enter your name.'); if (!f.emirate) return setErr('Pick your emirate.');
    const rate = Number(f.rate); if (!rate || rate < 0 || rate > 5000) return setErr('Enter your hourly rate in AED.');
    if (!spec.length) return setErr('Pick at least one specialty.');
    setBusy(true);
    try { await saveCoach(userId!, existing?.id, { name: f.name, emirate: f.emirate, specialties: spec, rate, years: num(f.years), languages: lang, certs: f.certs.split(',').map((x) => x.trim()).filter(Boolean), bio: f.bio, headline: f.headline }); await reload(); onDone(); }
    catch (x) { setErr(friendly((x as Error).message)); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="col" style={{ gap: 14 }} noValidate>
      <Text id="cf-name" label="Coach name" value={f.name} set={set('name')} required maxLength={60} />
      <Text id="cf-head" label="One-line pitch" value={f.headline} set={set('headline')} maxLength={90} placeholder="e.g. Shot mechanics for guards" />
      <div className="grid g2" style={{ gap: 12 }}>
        <Pick id="cf-em" label="Emirate" value={f.emirate} set={set('emirate')} options={emirates} placeholder="Choose" required />
        <Text id="cf-rate" label="Rate per hour (AED)" value={f.rate} set={set('rate')} inputMode="numeric" required />
      </div>
      <Text id="cf-years" label="Years coaching (optional)" value={f.years} set={set('years')} inputMode="numeric" />
      <Chips label="Specialties" options={COACH_SPECIALTIES} value={spec} set={setSpec} max={4} />
      <Chips label="Languages" options={LANGUAGES} value={lang} set={setLang} />
      <Text id="cf-certs" label="Certifications (optional, comma separated)" value={f.certs} set={set('certs')} hint="Shown as 'claimed' until TBR verifies them." />
      <Area id="cf-bio" label="About you" value={f.bio} set={set('bio')} />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-blade btn-block" disabled={busy} type="submit">{busy ? 'Saving…' : existing ? 'Save profile' : 'Create coach profile'}</button>
    </form>
  );
}

/* ---------- Academy ---------- */
export function AcademyForm({ existing, onDone }: { existing?: Academy; onDone: (id: string) => void }) {
  const { userId, reload } = useMe();
  const [f, setF] = useState({ name: existing?.name ?? '', emirate: existing?.emirate ?? '', area: existing?.area ?? '', tagline: existing?.tagline ?? '', founded: existing?.founded ? String(existing.founded) : '', fee: existing?.monthlyFee ? String(existing.monthlyFee) : '', trial: existing ? String(existing.trialPrice) : '0', trialNote: existing?.trialNote ?? '' });
  const [vibes, setVibes] = useState<string[]>(existing?.vibes ?? []); const [ages, setAges] = useState<string[]>(existing?.ageGroups ?? []); const [fac, setFac] = useState<string[]>(existing?.facilities ?? []);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    if (!f.name.trim()) return setErr('Enter the academy name.'); if (!f.emirate) return setErr('Pick an emirate.'); if (!ages.length) return setErr('Pick at least one age group.');
    const hue = existing?.hue ?? Math.floor(Math.random() * 360);
    setBusy(true);
    try { const id = await saveAcademy(userId!, existing?.id, { name: f.name, emirate: f.emirate as Academy['emirate'], area: f.area, tagline: f.tagline, vibes, schedule: existing?.schedule ?? [], trialPrice: Number(f.trial) || 0, trialNote: f.trialNote, facilities: fac, ageGroups: ages, founded: num(f.founded), monthlyFee: num(f.fee), hue }); await reload(); onDone(id); }
    catch (x) { setErr(friendly((x as Error).message)); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="col" style={{ gap: 14 }} noValidate>
      <Text id="af-name" label="Academy or club name" value={f.name} set={set('name')} required maxLength={70} />
      <div className="grid g2" style={{ gap: 12 }}>
        <Pick id="af-em" label="Emirate" value={f.emirate} set={set('emirate')} options={emirates} placeholder="Choose" required />
        <Text id="af-area" label="Area" value={f.area} set={set('area')} placeholder="e.g. Al Quoz" />
      </div>
      <Text id="af-tag" label="Tagline" value={f.tagline} set={set('tagline')} maxLength={90} placeholder="What makes it different, in one line" />
      <Chips label="Age groups" options={AGE_GROUPS} value={ages} set={setAges} />
      <Chips label="Vibe" options={VIBE_TAGS} value={vibes} set={setVibes} max={3} />
      <Chips label="Facilities" options={FACILITIES} value={fac} set={setFac} />
      <div className="grid g2" style={{ gap: 12 }}>
        <Text id="af-fee" label="Monthly fee (AED, optional)" value={f.fee} set={set('fee')} inputMode="numeric" />
        <Text id="af-found" label="Founded (year, optional)" value={f.founded} set={set('founded')} inputMode="numeric" />
      </div>
      <div className="grid g2" style={{ gap: 12 }}>
        <Text id="af-trial" label="Trial session price (AED, 0 = free)" value={f.trial} set={set('trial')} inputMode="numeric" />
        <Text id="af-tnote" label="Trial note" value={f.trialNote} set={set('trialNote')} placeholder="Bring shoes and water" />
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-blade btn-block" disabled={busy} type="submit">{busy ? 'Saving…' : existing ? 'Save academy' : 'Create academy page'}</button>
    </form>
  );
}

/* ---------- Scout ---------- */
export function ScoutForm({ onDone }: { onDone: () => void }) {
  const { userId, reload } = useMe();
  const [org, setOrg] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  return (
    <form className="col" style={{ gap: 14 }} onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await updateProfile(userId!, { organization: org.trim() || undefined }); await reload(); onDone(); } catch (x) { setErr((x as Error).message); setBusy(false); } }}>
      <Text id="sf-org" label="Organization (optional)" value={org} set={setOrg} placeholder="University, club, agency" />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-blade btn-block" disabled={busy} type="submit">Continue</button>
    </form>
  );
}
