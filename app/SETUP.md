# TBR app: setup

The app is real-data only. There is no demo content: every player, court, run, post and result is created by users and stored in Supabase.

## 1. Database (Supabase)

Open Supabase > SQL Editor.

- **New project:** paste `supabase/setup.sql` and Run. It is safe to run more than once.
- **Project that already ran the older setup:** paste `supabase/migrations/002_real_mode.sql` and Run. It also removes the old made-up demo courts.

Then, in Authentication:

- **Sign In / Providers > Email:** turn **Confirm email** off while testing, so password sign-up works straight away. Turn it on again before launch and set up a proper email sender (Authentication > SMTP), because the built-in email is limited to a few messages an hour.
- **URL Configuration:** set Site URL to your live address (for example the Vercel URL) and add it to Redirect URLs.
- **Google sign-in (optional):** enable it under Providers, then set `VITE_GOOGLE_AUTH=1`.

## 2. Environment

Copy `.env.example` to `.env` and fill:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (the publishable key). Never put the secret / service_role key in the app.

On Vercel, add the same two variables in Project Settings > Environment Variables.

## 3. Run

```bash
npm install
npm run dev
```

Build for production with `npm run build`.

## Notes

- **Map:** free OpenFreeMap tiles (OpenStreetMap data), no key. Users add real courts by dropping a pin.
- **Ratings:** 1v1 results are submitted by one player and confirmed by the other. Only confirmed results move ratings (Elo). Players under 5 games show as Provisional.
- **Privacy:** a player's exact birth date is never readable by other users, only the year. Children's Passports are created by a parent or guardian and start private.
- **Payments:** not built yet. Sessions and court hours are requests the coach or academy confirms; players pay on site. Promotions are free during launch.
- **Federation:** the `federation` role can only be granted by TBR staff in the database.
