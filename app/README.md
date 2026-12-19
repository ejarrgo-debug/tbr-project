# TBR app — the operating system for UAE basketball

One verified basketball identity for every player (the **TBR Passport**), and everyone in the game plugged into it.
Same "Night Trial" brand as the website: void black, chrome, the red blade at -17°.

## Run it

```bash
cd app
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/ (installable PWA)
```

Switch who you are with the role pill in the top bar: **Player, Parent, Coach, Academy/Club, Scout, Federation**.
To replay the intro: clear site data (or `localStorage.removeItem('tbr.onboarded')`).

## What's in it

| Area | Screens |
|---|---|
| **Passport** | Chrome ID card (tilt + flip to QR), rating ring, 12-month trend, skill radar, verified game log, coach evaluations, skill tests with percentiles, journey across academies/schools/countries |
| **Play** | 1v1 challenges with rating stakes preview, AI referee live match (camera or simulated), verdict + rating change, auto highlight reel, pickup runs, live court map with kings of the court, host a run, rankings (1v1/5v5, age, emirate), tiers |
| **Develop** | Coach marketplace, coach profile + booking + checkout, Coach HQ (schedule, earnings, evaluation → Passport), parent progress report card, training plan built from weak spots |
| **Run** | Academy dashboard (roster, attendance check-in, payments, proof of value), court exchange (book indoor hours / list your hall), talent radar (filters, shortlist, compare) |
| **Govern & compete** | Federation console concept (registrations with checks, eligibility, national talent heatmap, sanctioning), TBR events with qualification by rating and live brackets |

## Honest status

- **All people, academies, courts, coaches and results are demo data** (`src/data/mock.ts`), generated from a fixed seed and flagged in the UI.
- The federation console is a **proposal**; no federation has endorsed or adopted TBR. No sponsors or partners are claimed.
- Rating engine (`src/lib/rating.ts`) is real: Elo-style, opponent-adjusted, K shrinks with experience, capped margin bonus.

## Going live

**Step-by-step accounts and keys: see [SETUP.md](SETUP.md).** The court map is a real, free map (MapLibre + OpenFreeMap, no key). Supabase sign-in and live courts/runs are wired and switch on when their keys are in `.env`.

### Integration points

All in `src/lib/integrations.ts`, configured via `.env` (copy `.env.example`):

1. **Backend**: Supabase. Schema with RLS starters in `supabase/schema.sql`.
2. **Payments**: `checkout()` — call a UAE-licensed gateway from a server function; hold funds until the session is done.
3. **AI referee**: `VisionReferee` interface — stream frames to a pose + ball detection service; the demo simulator emits the same events.

## Stack

React 19 + TypeScript + Vite, Motion (Framer Motion) for all animation, React Router, Zustand, Lucide icons.
Mobile-first with bottom tabs, desktop sidebar from 1024px, reduced-motion respected, PWA manifest + service worker.
