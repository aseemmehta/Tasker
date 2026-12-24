# Tasker (public repo): Tasks

Last updated: 24 Dec 2026
Related: `apps-backend` (private, Cloudflare Worker + D1), `apps-local` (private, laptop export)

## Done
- [x] Convert single `index.html` to React + Vite
- [x] Storage options: browser cache, local JSON file, Google Drive (`drive.file`)
- [x] GitHub Pages deploy via GitHub Actions
- [x] Docker (dev and prod) with configurable host ports
- [x] Google client ID passed at build time from GitHub secret
- [x] Google sign-in fixed
- [x] Login page: Google account required, Drive is the only storage
- [x] Theme shared with the other apps on `aseemmehta.github.io` (`theme` key, `theme-init.js`)
- [x] Hardening: self-hosted fonts, strict CSP, nginx headers, pinned Docker digests and Action SHAs, lockfile

## Phase 1: GA4 with consent (done 28 Nov 2026)
- [x] Create GA4 property and get measurement ID
- [x] Add `GA_MEASUREMENT_ID` GitHub secret and pass it in the Build step
- [x] Consent banner (GA loads only after accept; choice remembered and changeable in Settings > Privacy)
- [x] No user identifiers sent to GA
- [x] Update CSP for GA domains
- [x] Checked locally (dev and prod build) and live on GitHub Pages; page hits visible in GA4
- [ ] GA4 Admin: Google signals off, event data retention 2 months, stream URL = `github.io` origin (deferred by choice, do later)
- [x] GitHub repo: secret scanning and push protection on
- [ ] Optional, maybe later: treat Do Not Track / Global Privacy Control as an automatic decline

## Google OAuth: publish consent screen
- [x] Replace `[YOUR NAME]` / `[CONTACT EMAIL]` in `public/privacy.html` and `public/terms.html`
- [x] Privacy policy, terms and README updated for required Google sign-in (24 Dec 2026)
- [ ] Deploy, then check `<site>/privacy.html` and `<site>/terms.html` open (no login)
- [ ] Google Auth Platform > Branding: app name, support email, developer contact, privacy and terms links
- [ ] Data Access: confirm only non-sensitive scopes (`drive.file`)
- [ ] Audience > Publish app; test Drive connect with a non-test-user account
- [ ] Authorized JS origins: `http://localhost:5273`, `http://localhost:8180`, `https://<user>.github.io`

## Phase 2 (frontend side only)
- [x] Add API URL as public build variable (`VITE_API_URL`; GitHub Actions variable `API_URL`; compose build arg)
- [x] Add API origin to CSP, from one source (`scripts/csp.mjs`) used by the meta tag and the nginx header
- [x] Copy `API.md` from `apps-backend` into `docs/API.md`
- [ ] Create the GitHub Actions variable `API_URL` once the Worker is deployed

## Phase 3: Opt-in sharing + leaderboard tab
- [ ] Opt-in toggle (off by default) with clear list of shared fields
- [ ] Display name field
- [ ] Send weekly summary to the API
- [ ] Leaderboard tab: % goals completed
- [ ] Leaderboard tab: time on goals
- [ ] Qualification rule (min 3 goals) as a constant
- [ ] k-anonymity (5+ users) on any popularity board
- [ ] "Delete my data" button
- [ ] Graceful behaviour when backend is down or signed out

## Docker
- [x] Compose host ports read `DEV_PORT` / `PROD_PORT` from `.env` (defaults 5273 / 8180); `.env` git-ignored, `.env.example` added
- [x] Prod image gets public build values (`VITE_GOOGLE_CLIENT_ID`, `VITE_GA_MEASUREMENT_ID`) as compose build args; `.env` kept out of the image
- [ ] Existing Docker setup still works after each phase (Phase 1: verified). Phase 2: rebuild the prod image and check `curl -sI http://localhost:8180` shows the CSP header

## Decisions
- GA ID is validated (`G-XXXX`); empty ID = no banner, no GA code
- CSP: GA script limited to the `gtag/js` path; connect/img limited to Google Analytics hosts
- Empty `VITE_GA_MEASUREMENT_ID` in local `.env` keeps test visits out of the GA property

## Notes
- No secrets, backend code or exported data in this repo.
- The `/.well-known/appspecific/com.chrome.devtools.json` CSP message in the prod build Console is Chrome DevTools probing; harmless.
- Google OAuth origins to keep registered: `http://localhost:5273`, `http://localhost:8180`, `https://<user>.github.io`.
- Sign out keeps the temporary local copy of the data (`session-ledger.v1`) in the browser. The privacy policy says so. Consider clearing it on sign-out later.
- The browser storage on `aseemmehta.github.io` is shared by all apps there: `theme` on purpose; `sl-consent-ga`, `sl-fid`, `sl-cid` only if another app uses the same names.
- Phase 3 needs a Google ID token for the Worker (the app only has a Drive access token today). Decide the approach when Phase 3 starts.
