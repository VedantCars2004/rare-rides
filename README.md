# Rare Rides

A mobile-first car-spotting game built with **Next.js 15 App Router, TypeScript, Tailwind CSS, Firebase Authentication, Firestore**, and a configurable server-only vision LLM (Google Gemini by default). Friends leaderboard, private garage, rarity scoring, unique display names.

## Run locally

1. Use Node.js 22. `npm install`.
2. Create a Firebase project. Add a **Web App** in Project Settings and copy its Firebase configuration into `.env.local` using `.env.example`.
3. Enable **Authentication → Sign-in method → Google** and **Email link (passwordless)** (Email/Password provider must also be enabled). Add `localhost` and your production domain under **Authentication → Settings → Authorized domains**. Google OAuth may require a configured support email.
4. Use the existing **Cloud Firestore** database. Captures are processed in memory and are not uploaded to Cloud Storage. Existing environment variables remain compatible.
5. Set `FIREBASE_SERVICE_ACCOUNT_JSON` to your Firebase service account JSON on **one line** (or base64-encoded JSON). Create it under Firebase Project Settings → Service Accounts. **Never use NEXT_PUBLIC\_ for this secret or commit it.** Alternatively configure Application Default Credentials on a trusted server.
6. Create a Gemini API key at https://aistudio.google.com/apikey and set `AI_API_KEY`, `AI_PROVIDER=gemini`, and `AI_MODEL=gemini-3.5-flash-lite` (or an available compatible model). Free-tier availability and quotas vary; verify in AI Studio. Do not submit sensitive photos to unpaid API services without reviewing their data terms. For OpenAI compatibility, set `AI_PROVIDER=openai`, `AI_MODEL` and optionally `AI_BASE_URL`.
7. Install Firebase CLI if necessary (`npm i -g firebase-tools`), log in, then deploy security rules and indexes: `firebase deploy --only firestore:rules,firestore:indexes --project YOUR_FIREBASE_PROJECT_ID`. Firestore compound index creation may take time.
8. `npm run dev` then visit <http://localhost:3000>. Run `npm run typecheck`, `npm test`, and `npm run build` before deploying to Vercel.

## Vercel

Import this GitHub repository into Vercel and add all `.env.local` values to Vercel Environment Variables (without committing secrets). Add your Vercel domain to Firebase Authentication's Authorized domains. Choose Vercel Node.js function runtime. Photos are resized in the client to 1200px and JPEG quality .85. Submissions larger than 4 MB are rejected to stay below Vercel Functions request-body limits.

## Game rules

Car identification returns validated JSON `{valid,make,model,generation_or_years,rarity,why}`. Rarity 1–10, and **points = rarity²** calculated only on the server. Examples: rarity 1 = 1 XP, 5 = 25 XP, 10 = 100 XP. Missing cars earn no points. AI JSON parsing is Zod validated and retried once on malformed responses. Production estimates are not verified automotive records.

The Gemini default is `gemini-3.5-flash-lite` with minimal thinking and a response schema. Existing `AI_MODEL=gemini-2.5-flash` settings also migrate to this model: the old endpoint returned 404 during production diagnostics. Its replacement cannot use a zero thinking budget ([Google’s migration notes](https://aistudio.google.com/docs/deprecations#gemini-2-5-flash-models)). Existing explicit `gemini-2.5-flash-lite` configurations retain their supported budget. Identification allows at most two 20-second requests; temporary upstream failures retry once, while credentials and quota failures do not retry. Scan errors distinguish unavailable configuration, quota, timeout, blocked photos, invalid AI responses, and database failures. Server logs include a correlation ID and safe error codes, never photographs, hints, API keys, or raw upstream errors. Failed scans keep their photo preview available for retry.

`node --env-file-if-exists=.env.local scripts/check-scan.mjs` is an explicit operator diagnostic for Gemini. It makes two image requests using the public example car photograph, comparing the legacy parameters with the current model. It never writes sightings or XP, never logs credentials, and does not run as part of normal builds. It uses provider quota and may incur charges; run it only when authorized. A successful provider diagnostic does not verify the authenticated Firestore save transaction.

`node --env-file-if-exists=.env.local --experimental-strip-types scripts/check-scan-flow.mjs` additionally uses the application's actual identification and validation code, checks Firebase authentication administration and profile reads, and exercises a real Firestore transaction and duplicate protection. Its temporary documents live only under `_diagnostics`, and are deleted in `finally`; it never creates accounts, real sightings, or XP. Run explicitly with authorization; it is not part of normal builds. This does not exercise a real player's camera or session cookie.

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

## One-page game

The product lives at `/`. **Hunt** opens the live camera. Three small controls open **My garage**, **Friends leaderboard**, and **Driver settings** as popups over the same showroom. Closing a popup returns to the game without navigation. Friends management and rankings share one list. Collection milestones, achievements, challenge previews, the separate rarity guide, and the multi-page navigation have been removed.

Google and email-link sign-in happen inside the popup. New players choose a unique Driver Tag there, then continue into the action they selected. New email links return to `/?open=hunt`; old `/login` links preserve their Firebase verification parameters when redirected. Legacy `/garage`, `/hunt`, `/leaderboard`, and `/profile` URLs redirect into the appropriate popup and the URL is cleaned back to `/`.

Garage cards show actual saved discoveries. Search and a rarity dropdown filter the collection. Inspecting a car happens inside that same popup; **Display in showroom** features its identity and closes the popup. The generic 3D vehicle is an original stylized illustration, not a reconstruction of the photographed car.

Hunt requests the camera when its popup opens. Capture, retake, identify, and the result all stay there. Successful identification reveals the collectible automatically after the existing server transaction saves it. The server’s committed XP totals determine level-up feedback. Duplicate cars receive zero additional XP. Closing the popup stops the camera and releases the temporary photo preview.

`lib/game.ts` contains shared progression, rarity tiers, and collection filters. Level thresholds are 0, 100, 250, 450, 700, 1000… XP. Car scoring remains rarity². Rarity tiers are Common 1–2, Uncommon 3–5, Rare 6–7, Exotic 8–9, and Legendary 10.

The full saved collection is available to search. For very large garages, add cursor pagination before scaling. No database migration or environment-variable change is required.

## Friends leaderboard

Open the trophy bubble, enter a friend’s exact Driver Tag, and select **Add**. Remove a driver with the cross beside their row. The player always remains on their own board, including with zero XP. Lists are directional and use stable account IDs, so Driver Tag changes preserve the connection. No requests, notifications, or reciprocal changes are sent.

Memberships live at `profiles/{ownerUid}/friends/{friendUid}`. Every membership operation uses the authenticated owner. The rankings API reads only that owner’s memberships and the corresponding profiles. Both `/api/leaderboard` and `/api/friends` require authentication and return private, non-cacheable responses. Existing Firestore rules deny direct client access to all collections.

## Graphics and device preferences

Three.js loads after authentication and collection readiness. Dragging or using arrow keys turns the car on its platform; the camera stays fixed so garage walls cannot block the view. Motion uses frame-rate-independent damping. Rendering pauses while a popup is open or the tab is hidden, and resuming does not jump ahead in the animation. Devices without WebGL get an original SVG illustration. A lost graphics context immediately shows that illustration and restores 3D after the context recovers. Sound is off by default. Motion respects the device’s reduced-motion setting. Device preferences persist locally, and **More options** in Driver settings contains the lower-resolution graphics switch and fullscreen control.

The manifest supports standalone presentation when added to a supported phone’s home screen. Fullscreen gives guidance when unavailable. Authentication, identification, and saving need a connection. Font and image source records are in `public/fonts/OFL.txt` and `public/images/CREDITS.md`.

## Verification and delivery

Run `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:browser`. Install Chromium with `npx playwright install chromium` if needed. The browser suite starts a local server using synthetic Firebase configuration. Stop an existing local server first, or start it with the configuration in `playwright.config.ts`.

Browser tests mock Firebase identity, sessions, data, and Gemini responses. Camera tests use Chromium’s synthetic live camera. Coverage includes one-page popup interactions, legacy links, email-link completion, Driver Tag conflicts, collection filtering, adding/removing friends, zero/empty/error states, camera permission/capture/cleanup, automatic success and duplicate results, responsive layouts, reduced motion, fallback graphics, and axe accessibility checks. Rendering regressions check actual car pixels through complete rotations, touch dragging, resizing, and real WebGL context loss/restoration. These do not replace live Google OAuth, email delivery, Firestore transaction, and physical-camera Gemini checks.

Pushing `main` in the existing GitHub repository triggers the production Vercel deployment at https://rare-rides.vercel.app. Keep environment files and service account credentials out of Git; `.gitignore` explicitly excludes downloaded Firebase Admin credentials.
