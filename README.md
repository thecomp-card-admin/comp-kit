# Comp Kit

Static starter for small phone-first apps. Plain HTML/CSS/JS, no build step, no framework, no trackers, no external calls.

What you get:

- Installable PWA with a service worker, so it works offline on GitHub Pages
- `kit/store.js`: localStorage wrapper with a versioned schema, migrations, and JSON export/import
- `kit/backup.js`: Export / Import / Reset panel, plus a demo banner and toast
- `/echo/`: big-tap, high-contrast landscape layout for a 1280x800 Echo Show 8 in Silk
- Demo mode: `?demo=1` loads `demo/seed.json` into sessionStorage and never touches real data
- `kit/fmt.js`: number, percent, money, compact and local-date helpers
- `kit/kit.css`: base styles with theme hooks (CSS variables), system fonts
- `theme.css`: the app's own identity (colors, type, shape, surface art), linked after `kit.css` on every page
- `tests/offline.js`: Playwright check (precache count = `ASSETS`, offline reload of `/` and `/echo/`, Echo fit, demo isolation, no console errors)

## Start a new app from this template

1. On GitHub: **Use this template → Create a new repository**. Public repo if you want free Pages.
2. Clone it next to your other app repos (not inside OneDrive).
3. Rename the app:
   - `app.js`: set `app:` in `createStore` to a new short id (it is the storage key and the backup id). Set `schema: 1`, your `defaults`, and remove the example migration.
   - `manifest.webmanifest`: `name`, `short_name`, colors.
   - `index.html` / `echo/index.html`: title and content.
   - `sw.js`: set `VERSION` to `<app>-v0.1.0` and list every file in `ASSETS`.
   - `icons/`: replace the PNGs (192, 512, maskable 512) and `icon.svg`.
   - `theme.css`: give the app its own identity (see below). `package.json`: set `name` to the repo name.
4. Replace `demo/seed.json` with fake data in the shape of your `defaults` (`{ "schema": 1, "data": { ... } }`).
5. Settings → Pages → Deploy from branch → `main` / root. URL: `https://<user>.github.io/<repo>/`.

## Identity (required)

Every app gets its own look, feel and name voice (VP rule, 2026-12-18). Stock kit styling is not a finished app.

- Put it all in `theme.css`. Never edit `kit/kit.css` for one app.
- Hooks: color (`--bg --surface --surface-2 --line --text --muted --accent --accent-ink --warn --bad --good --focus --topbar-bg --demo-bg --demo-ink`), type (`--font --font-display --mono --display-weight --display-case --display-spacing`), shape (`--radius --btn-radius --tab-radius --border-w --card-shadow --btn-shadow --btn-case --btn-spacing`), art (`--page-art --card-art`, CSS gradients only), size (`--tap`).
- Phone view on `:root`, Echo view on `.echo`.
- Limits: system fonts only (no webfonts, no external calls), text contrast 4.5:1 or better, tap targets 44px phone / 88px Echo, demo banner stays readable.
- Name voice: tab names, labels, empty states and toasts should sound like the app's world, not like a template.

## Light and dark (required for any light look)

`kit/look.js` goes in `<head>` before the stylesheets: `<script src="kit/look.js" data-app="my-app"></script>` (`../kit/look.js` on /echo/).
It sets `<html data-look="light|dark">`. In `theme.css` put light on `:root` and dark on `:root[data-look=dark]`, set `color-scheme`, and set `--bar` (the browser bar color) in both.
`CompLook.mount(el)` draws Auto / Light / Dark for a settings screen; `CompLook.button(el)` is the one-tap version for Echo pages. A dark-only app sets `<html data-look-only="dark">`.
Copy `tests/look.js` too and list the screens under `"look"` in package.json: it checks text contrast, fit, Auto, the Echo's 9 PM to 6 AM rule and that a picked look sticks.

## Rules that keep it working

- Use relative paths everywhere (`kit/kit.css`, `../sw.js`). Pages serves the app under `/<repo>/`.
- Every deploy: bump `VERSION` in `sw.js`. Phones keep the old cache until it changes.
- Add any new file to `ASSETS` in `sw.js`, or it will not load offline.
- Changing the shape of saved data: bump `schema` and add `migrate[oldSchema] = (data) => newData`. Never edit old migrations.
- Data lives on one device. Tell users to export backups.

## Storage API

```js
import { createStore } from './kit/store.js';
const store = createStore({ app: 'my-app', schema: 1, defaults: { items: [] }, migrate: {}, demoSeedUrl: 'demo/seed.json' });
await store.ready;            // demo seed loaded (no-op otherwise)
store.get();                  // current data
store.update(d => { d.items.push(x); });
store.subscribe(render);      // called after every save
store.download();             // backup file
store.importJSON(text);       // { ok, error }
store.demo;                   // true when ?demo=1
```

## Test

```
npm install
npx playwright install chromium
npm test
```
Add app checks at step 4 of `tests/offline.js`. Must pass before every push.

## Local run

```
python -m http.server 8000
```
Open `http://localhost:8000/`. Service workers need `localhost` or HTTPS.
