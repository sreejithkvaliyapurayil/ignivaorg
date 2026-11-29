# I-REX · Igniva Realestate Exchange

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
| `ci.yml` | Every push and pull request | Lint, strict TypeScript, domain integration tests, production build and Web artifact |
| `irex-web.yml` | Same-repository pull requests; pushes to `main` | Cloudflare Pages `pr-N` preview or production deployment and a URL in the run summary |
| `irex-web.yml` | Fork pull requests | Build artifact without deployment credentials |
| `irex-mobile.yml` | Manual dispatch with `signed=false` | Android debug APK and iOS Simulator app archive |
| `irex-mobile.yml` | `irex-vMAJOR.MINOR.PATCH` tag, or dispatch with `signed=true` | Signed Android AAB and iOS App Store IPA artifacts |

Create a separate Cloudflare Pages **Direct Upload** project with production branch `main`. In GitHub create environments `irex-preview` and `irex-production`. In each, set the following names. Scope the token to the Cloudflare account with Cloudflare Pages Edit. Deployments are skipped with a warning when configuration is missing, and the build remains downloadable.

| Name | GitHub setting | Value |
| --- | --- | --- |
| `CLOUDFLARE_PAGES_PROJECT` | Variable | Direct Upload project name |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | Cloudflare account ID |
| `CLOUDFLARE_API_TOKEN` | Secret | Account-scoped Cloudflare Pages Edit token |

The existing IGNIVA site uses its own GitHub Pages deployment. The I-REX build deploys only its own `dist/`.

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

Encode binary secrets locally with `openssl base64 -A -in YOUR_FILE` and paste into GitHub Secrets. For production, restrict signing environment access to trusted release tags or protected branches. No store API keys are needed for this artifact workflow. Upload an AAB to Google Play internal testing and an IPA through Apple Transporter to App Store Connect for TestFlight or submission. Store accounts, app registration, app review and any production financial features require separate setup. The GitHub Actions run number sets both native build numbers; if the stores already contain higher numbers, initialise the new release pipeline accordingly before uploading.

After merging to `main`, dispatch the mobile workflow from Actions, or push a signed-release tag once signing is configured:

```sh
git tag irex-v1.0.0
git push origin irex-v1.0.0
```

## Google sign-in and infrastructure admin

1. Create or select an owner-controlled Firebase project. Register a Web app, enable Google in Authentication → Sign-in method, and add the development and deployed hostnames to Authentication → Settings → Authorised domains. Use localhost for local Google sign-in and HTTPS for hosted phone testing.
2. Copy `.env.example` to `.env.local` and fill the four `VITE_FIREBASE_*` values from the Web app's Firebase configuration. Add the same four keys as GitHub repository **variables** for CI deployment and native artifacts. Restart Vite or rebuild after changing the values.
3. Create the Firestore database in production mode, sign the Firebase CLI in as the project owner, then deploy the repository rules from the `i-rex` directory with `npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID`.
4. Sign in to I-REX with the Google account that will administer the catalog once. Copy the UID from Firebase Authentication → Users. In a trusted Admin SDK environment that is authenticated to that Firebase project, grant the claim below. Keep Admin SDK credentials off the client and out of Git.

```js
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

initializeApp({ projectId: 'YOUR_PROJECT_ID' });
const auth = getAuth();
const user = await auth.getUser('ADMIN_UID');
if (!user.emailVerified || !user.providerData.some(provider => provider.providerId === 'google.com')) {
  throw new Error('The account must have a verified Google identity.');
}
await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true });
```

Sign out and back in as the administrator. Open **Account → Infrastructure admin console**, enter the property details and publish it. The public **Assets** catalog receives additions from Firestore. New entries are informational and carry no simulation or purchase terms. Admin rights are enforced in Firestore regardless of the interface.

### Google sign-in in native builds

- **Android.** Register the Firebase Android app as `com.ignivagroup.irex`. Add the SHA fingerprints for the debug, upload and Play signing certificates as applicable. Download the Google-enabled `google-services.json` into `android/app/` or use GitHub environment secret `FIREBASE_ANDROID_CONFIG_BASE64`. For local debug builds, register the local debug fingerprint. For signed builds distributed by Play, register the Play app-signing fingerprint. A GitHub runner's debug signing key may differ each run.
- **iOS.** Register the Firebase iOS app as `com.ignivagroup.irex`. Download its Google-enabled `GoogleService-Info.plist` into `ios/App/App/` or use environment secret `FIREBASE_IOS_CONFIG_BASE64`. `npm run native:ios` adds it to the Xcode target and inserts the provider callback scheme. Keep the downloaded plist and the generated Xcode changes local to your build.
- Set the native config secrets in the environment appropriate to the build, `irex-mobile-preview` or `irex-mobile-signing`. Without Firebase configuration the sandbox remains available.

## AI and robotics headlines

The feed uses publisher RSS/Atom from BBC News, TechCrunch, The Verge and WIRED. I-REX displays each headline, publisher, date and original link. Run `python3 scripts/refresh-news.py` to update the local snapshot. The web workflow polls hourly and can also run manually on `main`. Deploying its output to the Cloudflare Pages project publishes the updated snapshot. To refresh an installed mobile build without rebuilding it, set the GitHub repository variable `VITE_IREX_NEWS_URL` to the deployed HTTPS `/news.json` URL before packaging.
