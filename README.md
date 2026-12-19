# TBR · Trial By Rim

Two projects in one repo, same "Night Trial" brand (black, chrome, the red blade at -17°).

| Folder | What it is | Run it |
|---|---|---|
| `/` (root) | **Website**: Astro + GSAP + three.js, English and Arabic | `npm install && npm run dev` |
| `app/` | **TBR app**: the operating system for UAE basketball (Passport, 1v1, runs map, coaches, academies, federation view). React + Vite PWA, Supabase-ready | `cd app && npm install && npm run dev` |

Start with [`app/README.md`](app/README.md) and [`app/SETUP.md`](app/SETUP.md) for the app, and the existing [website README](README-website.md) for the site.

All players, coaches, academies, courts and results are demo data, flagged in the UI. No sponsors, partners or federation endorsement are claimed.
Copy `.env.example` to `.env` (in each project) to configure; never commit `.env` files or secret keys.
