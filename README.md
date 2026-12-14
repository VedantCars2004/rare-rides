# Rare Rides

A mobile-first car-spotting game built with **Next.js 15 App Router, TypeScript, Tailwind CSS, Firebase Authentication, Firestore**, and a configurable server-only vision LLM (Google Gemini by default). Friends leaderboard, private garage, rarity scoring, unique display names.

## Run locally

1. Use Node.js 22. `npm install`.
2. Create a Firebase project. Add a **Web App** in Project Settings and copy its Firebase configuration into `.env.local` using `.env.example`.
3. Enable **Authentication → Sign-in method → Google** and **Email link (passwordless)** (Email/Password provider must also be enabled). Add `localhost` and your production domain under **Authentication → Settings → Authorized domains**. Google OAuth may require a configured support email.
4. Use the existing **Cloud Firestore** database. Captures are processed in memory and are not uploaded to Cloud Storage. Existing environment variables remain compatible.
5. Set `FIREBASE_SERVICE_ACCOUNT_JSON` to your Firebase service account JSON on **one line** (or base64-encoded JSON). Create it under Firebase Project Settings → Service Accounts. **Never use NEXT_PUBLIC\_ for this secret or commit it.** Alternatively configure Application Default Credentials on a trusted server.
6. Create a Gemini API key at https://aistudio.google.com/apikey and set `AI_API_KEY`, `AI_PROVIDER=gemini`, and `AI_MODEL=gemini-2.5-flash` (or an available compatible model). Free-tier availability and quotas vary; verify in AI Studio. Do not submit sensitive photos to unpaid API services without reviewing their data terms. For OpenAI compatibility, set `AI_PROVIDER=openai`, `AI_MODEL` and optionally `AI_BASE_URL`.
7. Install Firebase CLI if necessary (`npm i -g firebase-tools`), log in, then deploy security rules and indexes: `firebase deploy --only firestore:rules,firestore:indexes --project YOUR_FIREBASE_PROJECT_ID`. Firestore compound index creation may take time.
8. `npm run dev` then visit <http://localhost:3000>. Run `npm run typecheck`, `npm test`, and `npm run build` before deploying to Vercel.

## Vercel

Import this GitHub repository into Vercel and add all `.env.local` values to Vercel Environment Variables (without committing secrets). Add your Vercel domain to Firebase Authentication's Authorized domains. Choose Vercel Node.js function runtime. Photos are resized in the client to 1200px and JPEG quality .85. Submissions larger than 4 MB are rejected to stay below Vercel Functions request-body limits.

## Game rules

Car identification returns validated JSON `{valid,make,model,generation_or_years,rarity,why}`. Rarity 1–10, and **points = rarity²** calculated only on the server. Examples: rarity 1 = 1 XP, 5 = 25 XP, 10 = 100 XP. Missing cars earn no points. AI JSON parsing is Zod validated and retried once on malformed responses. Production estimates are not verified automotive records.

- The private leaderboard shows only the signed-in player and drivers they explicitly add by exact Driver Tag (up to 100 friends), including players with zero XP. Friend lists are directional; adding a driver does not change that driver’s list.
- A signed-in user must choose a unique driver tag (stored in the existing displayName field) (3–20 ASCII letters, digits or underscores, case-insensitive uniqueness). Basic English profanity filter, not guaranteed comprehensive.
- Live camera capture via getUserMedia (HTTPS or localhost); no gallery picker. Captures are resized to 1200px JPEG. The server requires a photo, but cannot prove it came from a live camera against a modified client.
- Each account earns points once per normalized AI make/model/generation. Firestore transactions prevent concurrent duplicate awards. AI naming variations may bypass this; existing legacy sightings need migration before enabling this on an existing database.
- No application submission limit or image hashing. Provider quotas still apply; unrestricted submissions may exhaust free quota or increase costs.
- Private user garage returns the saved collection with earned XP totals, spotting dates, and clearly labeled illustrated vehicle art. Camera captures are discarded after identification. The app accesses Firebase solely from secure Next.js API routes, and Firebase client rules deny all reads/writes.

## Production/security notes

The app uses HttpOnly `Secure` `SameSite=Lax` Firebase session cookies. Auth endpoints validate Firebase ID tokens; server SDK makes all database writes. Collection uniqueness and scoring are Firestore transactions. Configure Firebase app check or WAF, billing budgets, moderation, Cloud monitoring, retention/delete-account policies, privacy policy, abuse controls, and backups before large-scale public launch. Firebase Admin bypasses rules, so API handlers must remain carefully authenticated and validated. Static analysis/tests do not replace end-to-end staging verification.

## Smoke tests

Test Google OAuth and email links; session cookie/logout; driver tag collisions and profanity; photo submissions and rejection of text-only submissions and forged MIME; 1/5/10 scoring; invalid car no XP; repeat vehicle with a different photo and concurrent duplicate attempts; friends leaderboard; another user's garage; AI failures; provider quota errors; Vercel deployment.

## UI and progression

Screens: full-viewport title screen and player garage lobby, `/hunt` live camera scanner, `/garage` collection, `/leaderboard` personal all-time friends rankings, `/profile` driver identity, and `/login` Google/email sign-in. A persistent game HUD and dock wrap every screen, with safe-area spacing and a central hunt action. Images and the display font are hosted locally; image source records are in `public/images/CREDITS.md`.

`lib/game.ts` contains the shared deterministic progression, rarity tiers, collection filters, and achievements. Level thresholds are 0, 100, 250, 450, 700, 1000… XP; every next level requires 50 more XP. Levels use the existing profile points total. Rarity tiers are Common 1–2, Uncommon 3–5, Rare 6–7, Exotic 8–9, and Legendary 10. Car scoring remains rarity². Achievements derive from saved sightings, without extra XP. Daily Challenges is a clearly labeled, non-rewarding preview.

The garage reads the full saved collection so achievements, manufacturer totals, and filters are not truncated at 100 sightings. For very large collections, add cursor pagination plus server-side aggregate stats before scaling. No database schema migration or environment-variable changes are needed.

## Browser verification

Run `npm run test:browser` (first install Chromium with `npx playwright install chromium` if needed). Playwright starts a local development server with synthetic Firebase client configuration and tests desktop and mobile Chromium. Stop any existing local server first, or run it with the same `rare-rides-ui-test` configuration from `playwright.config.ts`.

Browser tests mock Firebase identity, session, garage, leaderboard, profile, and Gemini submission responses. Camera tests use Chromium’s synthetic live camera. They cover navigation, email link feedback, driver tag onboarding/conflicts, stats failure, empty states, achievements, filters/sorting, podium and current rank, camera denial/cancel/capture/retake, scan failure/retry, success/duplicate reveals, narrow layouts, reduced motion, and axe accessibility checks. These are isolated UI tests, not proof of live Google OAuth, email delivery, Firestore transactions, or Gemini recognition. Complete those checks on production using a real account and physical camera.

## Delivery

The existing GitHub repository is connected to Vercel. Pushing `main` triggers the production deployment at https://rare-rides.vercel.app. Keep service account JSON files and local environment files out of Git; `.gitignore` explicitly excludes Firebase Admin credential downloads.

## Friends leaderboard

On **Leaderboard**, enter a friend’s exact **Driver Tag** and select **Add friend**. Remove a driver from the same panel. The player always remains on their own board. Friendships use stable account IDs, so changing a Driver Tag preserves the connection. No notifications, requests, or reciprocal changes are sent.

Memberships are stored additively at `profiles/{ownerUid}/friends/{friendUid}` with a creation timestamp. Existing profiles, scores, and sightings need no migration. All membership operations use the server-authenticated owner. The rankings API reads only that owner’s memberships and the corresponding profiles; it no longer queries the platform’s global player list. Both `/api/leaderboard` and `/api/friends` require authentication and return private, non-cacheable responses. Existing Firestore rules continue to deny direct client access, including to the new subcollection.

## Game presentation

The app opens directly into a garage lobby. There is no scrolling marketing home or website footer. Three.js loads on the first home-base visit and renders an original interactive showroom, with drag/arrow-key rotation, reset controls, and cosmetic paint changes. The same generic stylized model illustrates every selected collectible; it does not recreate the real photographed car. Devices without WebGL get an original SVG showroom and retain access to all collection and hunt functions.

Collection cards open vehicle dossiers. **Display in showroom** features that saved car’s identity in the lobby; the carousel cycles only through the player’s actual saved cars. Milestones and the rarity guide open as keyboard-accessible dialogs. Interface sounds are off by default. Optional motion respects the operating system’s reduced-motion preference, graphics can use a lower pixel ratio, and the renderer pauses when a menu is open or the tab is hidden. Preferences are stored on the device; featuring a car is temporary display state.

Successful scans are saved by the existing authenticated transaction before showing a sealed collectible. **Reveal discovery** unveils the real identification and awarded XP, and can play an optional short sound. The server returns the committed before/after XP totals so the level-up message uses the actual transaction. Duplicate scans keep their zero-XP response and skip the celebration. There is no additional claim request or second award.

The app manifest enables a standalone presentation when added to a supported phone’s home screen. The fullscreen control uses the browser API when supported, with guidance when unavailable. Sign-in, identification, and saving still require a connection; the app does not claim offline play.
