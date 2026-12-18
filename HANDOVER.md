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
