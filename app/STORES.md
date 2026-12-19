# Publishing TBR to Google Play and the App Store

The app is a React web app wrapped with [Capacitor](https://capacitorjs.com). The wrapper projects are already in this folder:

- `android/` : Android Studio project (makes the **AAB** that Google Play wants, or an APK for testing)
- `ios/` : Xcode project (makes the **IPA** for the App Store, Mac only)

App id: `ae.tbr.app` · App name: TBR (change in `capacitor.config.ts` before the first upload if needed; it can't be changed after).

## 0. One-time setup

1. Install Node 20+ and run `npm install` in this folder.
2. Create `.env` from `.env.example` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable key only, never the secret key). These are baked into the build.
3. In Supabase > Authentication > URL Configuration, the web address is enough; the apps sign in with email and password.

## 1. Android (Google Play)

```bash
npm run cap:android      # builds the web app, syncs, opens Android Studio
```

In Android Studio: **Build > Generate Signed Bundle / APK > Android App Bundle**. Create a keystore and keep it safe forever (losing it means you can't update the app). Upload the `.aab` in Google Play Console (account: $25 one time).

## 2. iPhone (App Store)

```bash
npm run cap:ios          # builds the web app, syncs, opens Xcode
```

In Xcode: select the App target > Signing & Capabilities > choose your team (Apple Developer account, about $99 per year), then **Product > Archive > Distribute App > App Store Connect**.

## 3. Store listing needs

- A privacy policy URL (the app collects name, email, date of birth, videos). Children under 13 are handled by a parent or guardian account, say so in the listing.
- Screenshots for phone sizes, an age rating, and a support email.
- Apple often rejects apps that are only a website in a wrapper (guideline 4.2). To pass review, plan to add native features, for example push notifications for challenges and confirmations, before submitting.

After any code change: `npm run cap:sync` to copy the new build into both projects.
