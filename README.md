# Rare Rides

A mobile-first car-spotting game built with **Next.js 15 App Router, TypeScript, Tailwind CSS, Firebase Authentication and Firestore**, and a configurable server-only vision LLM (Google Gemini by default). Public leaderboard, private garage, rarity scoring, unique display names.

## Run locally

1. Use Node.js 22. `npm install`.
2. Create a Firebase project. Add a **Web App** in Project Settings and copy its Firebase configuration into `.env.local` using `.env.example`.
3. Enable **Authentication → Sign-in method → Google** and **Email link (passwordless)** (Email/Password provider must also be enabled). Add `localhost` and your production domain under **Authentication → Settings → Authorized domains**. Google OAuth may require a configured support email.
4. Create **Cloud Firestore** on the Firebase Spark plan. Photos are processed transiently and never saved to Firestore, so the Spark plan does not require enabling paid Cloud Firestore.
5. Set `FIREBASE_SERVICE_ACCOUNT_JSON` to your Firebase service account JSON on **one line** (or base64-encoded JSON). Create it under Firebase Project Settings → Service Accounts. **Never use NEXT_PUBLIC_ for this secret or commit it.** Alternatively configure Application Default Credentials on a trusted server.
6. Create a Gemini API key at https://aistudio.google.com/apikey and set `AI_API_KEY`, `AI_PROVIDER=gemini`, and `AI_MODEL=gemini-2.5-flash` (or an available compatible model). Free-tier availability and quotas vary; verify in AI Studio. Do not submit sensitive photos to unpaid API services without reviewing their data terms. For OpenAI compatibility, set `AI_PROVIDER=openai`, `AI_MODEL` and optionally `AI_BASE_URL`.
7. Install Firebase CLI if necessary (`npm i -g firebase-tools`), log in, then deploy security rules and indexes: `firebase deploy --only firestore:rules,firestore:indexes --project YOUR_FIREBASE_PROJECT_ID`. Firestore compound index creation may take time.
8. `npm run dev` then visit <http://localhost:3000>. Run `npm run typecheck`, `npm test`, and `npm run build` before deploying to Vercel.

## Vercel

Import this GitHub repository into Vercel and add all `.env.local` values to Vercel Environment Variables (without committing secrets). Add your Vercel domain to Firebase Authentication's Authorized domains. Choose Vercel Node.js function runtime. Photos are resized in the client to 1200px and JPEG quality .85, and submissions larger than 4 MB are rejected to stay below Vercel Functions request-body limits.

## Game rules

Car identification returns validated JSON `{valid,make,model,generation_or_years,rarity,why}`. Rarity 1–10, and **points = rarity²** calculated only on the server. Examples: rarity 1 = 1 XP, 5 = 25 XP, 10 = 100 XP. Missing cars earn no points. AI JSON parsing is Zod validated and retried once on malformed responses. Production estimates are not verified automotive records.

- Public leaderboard shows top 100 players by points.
- A signed-in user must choose a unique display name (3–20 ASCII letters, digits or underscores, case-insensitive uniqueness). Basic English profanity filter, not guaranteed comprehensive.
- Live camera capture via getUserMedia (HTTPS or localhost); no gallery picker. Captures are resized to 1200px JPEG. The server requires a photo, but cannot prove it came from a live camera against a modified client.
- Each account earns points once per normalized AI make/model/generation. Firestore transactions prevent concurrent duplicate awards. AI naming variations may bypass this; existing legacy sightings need migration before enabling this on an existing database.
- No application submission limit or image hashing. Provider quotas still apply; unrestricted submissions may exhaust free quota or increase costs.
- Private user garage displays up to 100 most recent sightings and short-lived signed image links. The app accesses Firebase solely from secure Next.js API routes, and Firebase client rules deny all reads/writes.

## Production/security notes

The app uses HttpOnly `Secure` `SameSite=Lax` Firebase session cookies. Auth endpoints validate Firebase ID tokens; server SDK makes all database writes. Collection uniqueness and scoring are Firestore transactions. Configure Firebase app check or WAF, billing budgets, moderation, Cloud monitoring, retention/delete-account policies, privacy policy, abuse controls, and backups before large-scale public launch. Firebase Admin bypasses rules, so API handlers must remain carefully authenticated and validated. Static analysis/tests do not replace end-to-end staging verification.

## Smoke tests

Test Google OAuth and email links; session cookie/logout; display name collisions and profanity; photo submissions and rejection of text-only submissions and forged MIME; 1/5/10 scoring; invalid car no XP; repeat vehicle with a different photo and concurrent duplicate attempts; public leaderboard; another user's garage; signed URL expiry; AI failures; provider quota errors; Vercel deployment.

## GitHub

Create an empty repo, then `git init && git add . && git commit -m "feat: initial Rare Rides Firebase app" && git branch -M main && git remote add origin https://github.com/VedantCars2004/rare-rides.git && git push -u origin main`.
