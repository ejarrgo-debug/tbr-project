# Making TBR live

Everything below is free to start. Each step switches one part of the app from demo data to real.
Put the keys in a file called `.env` in this folder (copy `.env.example`), then restart `npm run dev`.

## 1. Map: nothing to do

The court map uses **MapLibre + OpenFreeMap** (OpenStreetMap data): free, no account, no API key, no usage limits, commercial use allowed with the map credit that's already shown in the corner. It covers the whole UAE. To change the look, set `VITE_MAP_STYLE` to another style URL (e.g. `https://tiles.openfreemap.org/styles/liberty` for light).

## 2. Supabase (accounts + database), about 15 minutes

1. Sign up at supabase.com, create a project (region: closest to the UAE, e.g. Mumbai or Frankfurt).
2. SQL Editor > paste all of `supabase/schema.sql` > Run.
3. Optional: paste `supabase/seed.sql` > Run, so the map has demo courts until real ones are added.
4. Project Settings > API: copy **Project URL** and the **anon public** key into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Authentication > URL Configuration: Site URL = your live domain (or `http://localhost:5173` for now), and add the same under Redirect URLs.
6. Optional "Continue with Google": Authentication > Providers > Google, using an OAuth client from the same Google Cloud project.

What goes live with this step: sign in (email link, Google), courts and runs from the database. Players, coaches, academies and rankings stay on demo data until real people sign up; that wiring is the next build step.

## 3. Hosting (Vercel), about 10 minutes

1. Put this `app` folder in a GitHub repository (private is fine).
2. vercel.com > Add New Project > import the repo. Framework: Vite. `vercel.json` is already set up.
3. Settings > Environment Variables: add the same `VITE_...` values as your `.env`.
4. Deploy. Add the Vercel URL (and later your own domain) to the Supabase redirect URLs.

## Never put in `.env` or the browser

Supabase **service_role** key, payment **secret** keys. Those only ever go in server functions.

## After this

- Real courts: add them in Supabase > Table Editor > courts (name, area, emirate, exact lat/lng).
- Payments: a UAE-licensed gateway with a business account (needs a trade licence).
- AI referee: a vision model service; the app already speaks its event format (`src/lib/integrations.ts`).
