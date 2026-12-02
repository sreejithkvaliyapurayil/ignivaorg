# I-REX · Igniva Real Estate Exchange Limited

I-REX is IGNIVA’s cross-platform sandbox for fractional commercial real estate tokenisation and LLP contributions. **I** comes from **Igniva**, **RE** from **Realestate**, and **X** from **Exchange**. The Instagram reference is a FraX explainer. The I-REX wordmark and interface use an original IGNIVA design.

## Architecture

- `src/app.ts`, `src/style.css` and `index.html` provide a responsive, keyboard-accessible interface and a crawlable landing page.
- `src/domain.ts` owns the offering and ledger contracts, calculations and subscription rules. `src/catalog.ts` seeds fictional commercial offerings. Property imagery is illustrative and comes from the IGNIVA Group site.
- `src/sandbox.ts` implements the typed `SandboxGateway` using versioned device-local browser storage. Nothing leaves the device. Browse mode prevents allocation, payouts, reset and ledger access. The demo checks tier and simulated KYC. Tier changes simulate investor eligibility and are not account authentication.
- `android/` and `ios/` are Capacitor shells that package exactly the same Web build. The bundle identifier is `com.ignivagroup.irex`.
- `SandboxGateway` documents use cases for a future asynchronous authenticated API. A live deployment would require a verified identity provider, server-side authorisation and KYC/AML, transactional idempotent reservations, immutable audit records, private document access and jurisdiction-specific offering approval. Any chain adapter belongs behind that API. This repository ships only the sandbox.

Confirm legal rights and requirements using the definitive offering documents and qualified counsel. The examples model possible mechanics and never collect funds, KYC documents, signatures or wallet addresses. Assets, returns, valuations and portfolio data are fictional. The sandbox is single-user and local to one browser or device. Export a statement from the portfolio to view the ledger outside the app.

## Run locally

Use Node 24 and npm. From the repository root:

```sh
cd i-rex
npm ci
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`. To run the production Web build locally, run `npm run build && npm run preview`.

**Android** requires Android Studio, the Android 36 SDK and a Java 21 JDK. Start an emulator or connect a debugging-enabled device, then run:

```sh
npm run native:android
npx cap run android
```

**iOS** requires macOS, Xcode 26 and an installed iOS simulator runtime. Run:

```sh
npm run native:ios
npx cap run ios
```

For platform IDEs, run `npx cap open android` or `npx cap open ios`. After editing shared code, run the corresponding `native:*` script to rebuild and sync. Run `npm run lint && npm run typecheck && npm test && npm run build` for the same checks as CI.

Try Sandbox → Enable Sandbox play mode → select Verified → Marketplace → open a deal → Review allocation → select its structure and acknowledge risks → confirm. On Portfolio, advance one simulated month at a time and export the ledger. Turn Sandbox off to return to browse mode. Reset clears local demo orders and payouts and returns the tier to Visitor.

## GitHub Actions

| Workflow | Trigger | Result |
| --- | --- | --- |
| `ci.yml` | Every push and pull request | Lint, TypeScript, domain tests and Web artifact |
| `irex-web.yml` | Pull requests | Downloadable Web preview |
| `irex-web.yml` | Pushes to `main`, hourly schedule, manual dispatch on `main` | GitHub Pages deployment with the IGNIVA website at the root and I-REX at `/i-rex/` |
| `irex-mobile.yml` | Relevant pull requests or manual dispatch | One `I-REX.apk` download for Android devices |
| `irex-mobile.yml` | Manual dispatch with `signed=false` | iOS Simulator app archive |
| `irex-mobile.yml` | Release tag or dispatch with `signed=true` | Signed Android AAB and one iOS IPA. Select `ios_ad_hoc=true` on dispatch to export for registered iPhones. |

### GitHub Pages HTTPS

After merging, open [repository Pages settings](https://github.com/sreejithkvaliyapurayil/ignivaorg/settings/pages), choose **GitHub Actions** as the source, preserve the existing `www.ignivagroup.com` custom domain and enable **Enforce HTTPS** when available. Run **I-REX HTTPS on GitHub Pages** on `main` once. The workflow deploys both the existing homepage and the built app, keeping the app at [www.ignivagroup.com/i-rex/](https://www.ignivagroup.com/i-rex/). The Pages workflow needs no Cloudflare credentials.

For web Google sign-in, enable Google in Firebase Authentication, add `www.ignivagroup.com` to Firebase Authorised domains, and add the four `VITE_FIREBASE_*` variables below to GitHub before rerunning the deployment.

Create the GitHub environment `irex-mobile-signing` and add these secrets:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64 of the Play upload keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Upload key alias |
| `ANDROID_KEY_PASSWORD` | Upload key password |
| `APPLE_TEAM_ID` | Apple Developer team identifier |
| `IOS_DISTRIBUTION_CERT_BASE64` | Base64 of Apple Distribution certificate and private key exported as PKCS#12 |
| `IOS_DISTRIBUTION_CERT_PASSWORD` | PKCS#12 export password |
| `IOS_PROVISIONING_PROFILE_BASE64` | Base64 of App Store distribution profile for `com.ignivagroup.irex`, matching the certificate |
| `IOS_AD_HOC_PROFILE_BASE64` | Base64 of the ad hoc distribution profile matching the certificate and including each test iPhone's UDID |

Encode binary secrets locally with `openssl base64 -A -in YOUR_FILE` and paste into GitHub Secrets. For production, restrict signing environment access to trusted release tags or protected branches. No store API keys are needed for this artifact workflow. Upload an AAB to Google Play internal testing and an IPA through Apple Transporter to App Store Connect for TestFlight or submission. Store accounts, app registration, app review and any production financial features require separate setup. The GitHub Actions run number sets both native build numbers; if the stores already contain higher numbers, initialise the new release pipeline accordingly before uploading.

For an iPhone installer, register the device in the Apple Developer account, create the ad hoc profile, then dispatch with both `signed` and `ios_ad_hoc` enabled. Download `I-REX.ipa` and install it on a registered device with Xcode's Devices and Simulators or Apple Configurator on Mac. The App Store export is for TestFlight or submission. For Android, download `I-REX.apk` and open it on your test device.

After merging to `main`, dispatch the mobile workflow from Actions, or push a signed-release tag once signing is configured:

```sh
git tag irex-v1.0.0
git push origin irex-v1.0.0
```

## Google sign-in and infrastructure admin

1. Create or select an owner-controlled Firebase project. Register a Web app, enable Google in Authentication → Sign-in method, and add the development and deployed hostnames to Authentication → Settings → Authorised domains. Use localhost for local Google sign-in and HTTPS for hosted phone testing.
2. Copy `.env.example` to `.env.local` and fill the four `VITE_FIREBASE_*` values from the Web app's Firebase configuration. Add the same four keys as GitHub repository **variables** for CI deployment and native artifacts. Restart Vite or rebuild after changing the values.
3. Create the Firestore database in production mode, sign the Firebase CLI in as the project owner, then deploy the repository rules from the `i-rex` directory with `npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID`.
4. Sign in to I-REX with either `ignivatechisland@gmail.com` or `sreejithkvaliyapurayil@gmail.com`. Only these verified Google identities can open the admin console or publish infrastructure listings under the deployed Firestore rules. Any other signed-in Google user has a standard investor account and can browse the three demo offerings and simulate an allocation. Catalog additions are informational and do not create investment offerings. Guest sandbox access remains available.

Open **Account → Infrastructure admin console**, enter the property details and publish the listing. Changing the admin list requires updating both `src/roles.ts` and `firestore.rules`, rebuilding the app and deploying the Firebase rules.

### Google sign-in in native builds

- **Android.** Register the Firebase Android app as `com.ignivagroup.irex`. Add the SHA fingerprints for the debug, upload and Play signing certificates as applicable. Download the Google-enabled `google-services.json` into `android/app/` or use GitHub environment secret `FIREBASE_ANDROID_CONFIG_BASE64`. For local debug builds, register the local debug fingerprint. For signed builds distributed by Play, register the Play app-signing fingerprint. A GitHub runner's debug signing key may differ each run.
- **iOS.** Register the Firebase iOS app as `com.ignivagroup.irex`. Download its Google-enabled `GoogleService-Info.plist` into `ios/App/App/` or use environment secret `FIREBASE_IOS_CONFIG_BASE64`. `npm run native:ios` adds it to the Xcode target and inserts the provider callback scheme. Keep the downloaded plist and the generated Xcode changes local to your build.
- Set the native config secrets in the environment appropriate to the build, `irex-mobile-preview` or `irex-mobile-signing`. Without Firebase configuration the sandbox remains available.

## AI and robotics headlines

The feed uses publisher RSS/Atom from BBC News, TechCrunch, The Verge, WIRED, The Economic Times, ET Datacenters and The Robot Report. I-REX displays each headline, publisher, date and original link. Run `python3 scripts/refresh-news.py` to update the local snapshot. The web workflow polls hourly and can also run manually on `main`. GitHub Pages publishes the updated snapshot at `/i-rex/news.json`. To refresh an installed mobile build without rebuilding it, set the GitHub repository variable `VITE_IREX_NEWS_URL` to a different HTTPS news URL before packaging. The native workflow defaults to `https://www.ignivagroup.com/i-rex/news.json`.


### Android download and launch counts

The website download button sends users to the GitHub release asset. In the
[release API response](https://api.github.com/repos/sreejithkvaliyapurayil/ignivaorg/releases/tags/irex-android-v1.0.7),
the APK asset's `download_count` is a cumulative count for that file. It includes
verification downloads and repeat downloads. APKs distributed by other links
or shared as files do not contribute to this count.

For launches, use the [I-REX Firebase project](https://console.firebase.google.com/project/i-rex-b0a7c/analytics/app/dashboard).
If Google Analytics is not linked, a project owner can enable it under
**Project settings → Integrations → Google Analytics**. In Analytics, filter
Events to the Android stream and relevant app version. Use `first_open` for
first launches after installation or reinstallation, and `app_update` for
first launches following an upgrade where Analytics can detect the upgrade.
Older app versions without the SDK and installs that have never launched
cannot be measured retroactively. Download and launch totals are aggregate
and cannot be matched per person.

### Website visits and iPhone guide taps

In the I-REX Google Analytics property's Web stream, look for
`irex_site_open` (one event per page load) and `iphone_install_link_click`
(one event per activation of the iPhone install guide link). To verify live
activity, use **Reports → Realtime → Event count by Event name**. Historical
event counts appear in **Reports → Engagement → Events**. The guide tap shows
interest in the iPhone installation instructions. Adding I-REX to the Home
Screen is a separate action outside this measurement.
