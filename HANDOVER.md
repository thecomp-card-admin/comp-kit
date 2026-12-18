# HANDOVER: Comp Kit v0 (2026-12-18)

## Built
- Static template, no build step. Files: `index.html` (Tally demo), `app.js`, `echo/index.html`, `kit/{store,fmt,pwa,backup}.js`, `kit/kit.css`, `sw.js`, `manifest.webmanifest`, `demo/seed.json`, `icons/`.
- PWA: manifest + service worker (network-first for pages, cache-first for assets, versioned cache, old caches deleted on activate). Reloads once only when an update takes over, not on first install.
- Storage adapter: versioned envelope `{app, schema, updatedAt, data}`, ordered migrations, corrupt-data copy kept, in-memory fallback if storage is blocked, `navigator.storage.persist()` request.
- Export/import: JSON backup file named `<app>-backup-YYYY-MM-DD.json`; import checks the app id and migrates older schemas.
- Demo mode: `?demo=1` uses sessionStorage under `<app>:demo`, seeded from `demo/seed.json`, with a banner.
- `/echo/`: 1280x800 landscape, 96px tap targets, black background.
- Tested in headless Chrome: phone 390x844, Echo 1280x800, offline reload, schema 1→2 migration, demo isolation, export.

## Next
- Use it as the base for each new app (Blue Team Arcade is the first).
- If a second app needs shared state across devices, decide then (artifact db or a sync file); out of scope for v0.

## Known gaps
- Not tested on a real Echo Show 8 / Silk or on iOS Safari yet.
- iOS has no install prompt; users add to Home Screen from the Share menu.
- Keyboard focus and reduced motion checked in CSS only, not with a screen reader.

## Update the kit
Change files in `kit/`, then copy them into apps that use the kit. Apps do not pull kit updates automatically.

## v0.2 (2026-12-18)
- Theme hooks: `kit/kit.css` reads every look decision from CSS variables (color, type, shape, surface art, size). Each app keeps its identity in root `theme.css`, linked after the kit and app CSS on every page and listed in `ASSETS`.
- `tests/offline.js` + `package.json` added (template test; apps add their own checks at step 4).
- `/echo/` now links the icon (no stray `/favicon.ico` request offline).
- Copied by hand into Tax Office and Blue Team Arcade (no auto-sync).

## v0.3 (2026-12-18): swipe
- `kit/swipe.js`: horizontal swipe = next/previous tab in nav order (`nav.tabs a[href^="#"]`). Ignores inputs, selects, sliders, the tab bar, sideways scrollers, `[data-noswipe]`, the outer 24 px (iOS back gesture) and any `ignore` selector the app passes (game areas). 60 px, mostly horizontal (|dx| >= 2|dy|), within 800 ms, one finger. Reduced motion: no slide.

## v0.4 (2026-12-18): accounts + sync (design: project doc claude/accounts-sync-design.md, VP approved A-D)
- `supabase/slate.sql`: table `slate_records` (user, app, store, id, jsonb, marker, `u`, device, seq), RLS own rows, read grants via `slate_grants` (DeskHub Pi user), RPC `push_slate` (newest `u` wins, ties higher device). Runs in Habits' `habit-app` project; Habits' `records` untouched.
- `kit/account.js`: email 6-digit code (`create_user:false`), session `comp-acct` shared by every app on the origin, refresh under a Web Lock, no SDK.
- `kit/sync.js`: app gives `toRecords(data)` + `apply(data, store, id, value|null)`; per-record hashes find changes; offline queue; first link pulls first (account wins unless the record carries its own newer `u`); other-account pause; demo never syncs.
- `kit/account-ui.js`: sign-in card + header chip, themed by each app's theme.css.
- Tests: `npm run test:sql` (23 checks: RLS isolation, grants, refused copies, markers, size cap, cascade) against `tests/supa-standin.js` (local Postgres 16 with Supabase roles + an Auth/REST gateway). App-level sync tests live in each app (Tax Office: tests/sync.js).
- Copy kit files into apps by hand (no auto-sync); copy `supabase/slate.sql` + `tests/supa-standin.js` too.
