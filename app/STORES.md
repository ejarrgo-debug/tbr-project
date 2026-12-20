# Publishing TBR to Google Play and the App Store

Everything for the stores is ready in this repo. You only need your developer accounts.

- `store/LISTING.md`: name, descriptions, keywords, URLs, in English and Arabic. Copy and paste.
- `store/PRIVACY_AND_RATINGS.md`: the answers for Apple App Privacy, Google Data safety, age ratings and target audience.
- `store/screenshots/`: iPhone 6.9" (1320×2868) and Android phone (1080×1920) screenshots, in upload order, plus the Google feature graphic (1024×500).
- `store/icons/`: App Store icon (1024×1024, no transparency) and Google Play icon (512×512).
- `android/` and `ios/`: the native projects. App id `ae.tbr.app`, version 1.0 (1), iPhone only, portrait.

**How updates work:** the store app opens the live TBR site (`LIVE_URL` in `capacitor.config.ts`). Every change Hassan pushes goes live to all phones on their next open, with no new upload. A new upload is only needed to change the icon, name, permissions or native plugins.

## Before you start

1. Install Node 20 or newer, then run `npm install` in this `app` folder.
2. No keys or passwords from Hassan are needed.
3. Create a **review account** in the live app for Apple and Google to sign in with (see "Review notes" below). Hassan can make it: sign up at https://tbrprojecttttapp.vercel.app as a Player with an email you control.

## Android (Google Play)

```bash
npm run cap:android
```

Android Studio opens. Then:

1. **Build > Generate Signed App Bundle or APK > Android App Bundle**.
2. Create a new keystore. Save the file and both passwords somewhere safe forever: without it you can never update the app.
3. Pick **release**, then Create. You get `app-release.aab`.
4. In Google Play Console: Create app > name "TBR: Trial by Rim", app, free.
5. Fill **Store listing** from `store/LISTING.md` and upload the images from `store/screenshots/android-phone/` and `store/screenshots/google-feature-graphic-1024x500.png` and `store/icons/play-icon-512.png`.
6. Fill **App content** from `store/PRIVACY_AND_RATINGS.md` (privacy policy, data safety, content rating, target audience, ads: no, account deletion URL).
7. **Testing > Closed testing** first if your developer account is new (Google requires 12 testers for 14 days on new personal accounts), then **Production > Create release** and upload the `.aab`.

## iPhone (App Store)

Needs a Mac with Xcode, and the iOS platform installed in Xcode (Settings > Components).

```bash
npm run cap:ios
```

Xcode opens. Then:

1. Select the **App** target > **Signing & Capabilities** > pick your team. Keep the bundle id `ae.tbr.app`.
2. Choose **Any iOS Device (arm64)** as the destination, then **Product > Archive**.
3. In the Organizer: **Distribute App > App Store Connect > Upload**.
4. In App Store Connect: New App > iOS, name "TBR: Trial by Rim", bundle id `ae.tbr.app`, SKU `tbr-ios`.
5. Fill the listing from `store/LISTING.md`, upload `store/screenshots/iphone-6.9/` (6.9" display), and fill **App Privacy** and **Age Rating** from `store/PRIVACY_AND_RATINGS.md`.
6. Pick the uploaded build, add the review notes below, and Submit for Review.

## Review notes (paste into both stores)

```
Sign-in is required. Review account:
Email: <the review account email>
Password: <its password>

The account is a Player.

Where to find what you may check:
- Delete account: tap the account icon (top right) > Delete my account.
- Report or block: tap the ••• button on any post or profile.
- Terms (shown and agreed at sign-up), Privacy, Support: account icon > Privacy and safety.
- Reports are reviewed by the TBR team within 24 hours in the owner dashboard.

Native features used: camera and photo library (profile photos, short clips),
location (Near me on the court map, used on the device only), haptics,
offline screen, Android back button.
```

## Things that commonly get an app rejected, and how this build handles them

| Requirement | Status |
|---|---|
| Account deletion inside the app (Apple 5.1.1, Google) | Done: account icon > Delete my account. Web page for Google: /delete-account |
| Report and block for user content (Apple 1.2) | Done: ••• menu on posts and profiles. Owner inbox in the dashboard |
| Terms agreed at sign-up, zero tolerance stated (Apple 1.2) | Done: required checkbox on sign-up |
| Privacy policy and support links | Done: /privacy, /support, also inside the app |
| Permission explanations (camera, photos, microphone, location) | Done in `ios/App/App/Info.plist` and the Android manifest |
| Export compliance question | Answered in Info.plist (no custom encryption) |
| Sign in with Apple (only needed if Google sign-in is shown) | Google sign-in is turned off, so not needed |
| "Just a website" (Apple 4.2) | Risk remains. The app has native camera, photos, location, haptics and an offline screen. If Apple rejects for 4.2, reply that this is a community app with native features, and tell Hassan: push notifications are the next native feature to add |

After any change to the native shell: `npm run cap:sync`, raise the version (Xcode: Version and Build; Android: `versionCode` and `versionName` in `android/app/build.gradle`), and upload again.
