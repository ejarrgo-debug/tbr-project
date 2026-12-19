# Publishing TBR to Google Play and the App Store

The store apps are a thin native shell ([Capacitor](https://capacitorjs.com)) that opens the live TBR website (`LIVE_URL` in `capacitor.config.ts`).
**Hassan updates the product from GitHub; every change goes live to all phones on their next open, with no store upload.**
A new store upload is only needed to change the shell itself (icon, name, permissions, native plugins), maybe a couple of times a year.
The wrapper projects are already in this folder:

- `android/` : Android Studio project (makes the **AAB** that Google Play wants, or an APK for testing)
- `ios/` : Xcode project (makes the **IPA** for the App Store, Mac only)

App id: `ae.tbr.app` · App name: TBR (change in `capacitor.config.ts` before the first upload if needed; it can't be changed after).

## 0. One-time setup

1. Install Node 20+ and run `npm install` in this folder.
2. No keys are needed: the shell loads the live site, which already has its settings.
3. Quick Android test without installing anything: GitHub > Actions > "Android build" > the latest run > download the `TBR-android-test-apk` file.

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
