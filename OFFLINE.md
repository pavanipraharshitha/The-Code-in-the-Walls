# Offline support (Phase A)

The game now loads everything from its own folder (no CDN) and registers a service worker that caches it.

## Run it
    npm install            # only needed to (re)build vendor/
    npm start              # npx serve .   -> open http://localhost:3000
Offline mode needs **HTTPS or localhost** (not file://). Visit once online; the start menu then shows
"OFFLINE READY ✓". After that the game starts with the server stopped / no network.

## IMPORTANT: after changing any game file
The service worker serves cached files first. After editing anything under `js/`, `index.html`,
`styles.css`, `vendor/` or `icons/`, run:

    npm run build:offline  # regenerates precache-manifest.js (file list + version hash)

Otherwise players keep seeing the old files. Open the game with `?nosw` to remove the service worker
and its cache while debugging. `npm run prepare:offline` also re-creates `vendor/` from node_modules.

## Language runtimes (extension point)
`js/runtimes/RuntimeRegistry.js` decides which languages can run. Only JavaScript is registered as ready
(isolated Worker + 3 s hard timeout + loop guard). Python, C, C++ and Java are placeholders that report
"... is not configured" and execute nothing. A future runtime replaces its placeholder with
`registerRuntime({ id, label, tool, check(), load?(), run(), cancel?() })` in `js/runtimes/index.js`.
Large optional packs should use caches named `ditw-pack-*` (the service worker never deletes those).
