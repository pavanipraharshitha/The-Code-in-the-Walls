// offline.js — registers the service worker and reports offline-readiness in #offline-status.
// Nothing here can stop the game from starting: every failure just changes the status text.
const el = () => document.getElementById('offline-status');

export const offlineInfo = { state: 'checking', message: '' };

function show(state, message) {
    offlineInfo.state = state; offlineInfo.message = message;
    const e = el();
    if (e) { e.dataset.state = state; e.textContent = message; }
    document.dispatchEvent(new CustomEvent('offline-status', { detail: { ...offlineInfo } }));
}

function askWorker(worker) {
    return new Promise((resolve) => {
        const ch = new MessageChannel();
        const t = setTimeout(() => resolve(null), 2500);
        ch.port1.onmessage = (ev) => { clearTimeout(t); resolve(ev.data); };
        worker.postMessage({ type: 'GET_STATUS' }, [ch.port2]);
    });
}

async function report(reg) {
    const worker = reg.active;
    if (!worker) return;
    let st = await askWorker(worker);
    if (st && st.cached < st.expected && navigator.onLine && !report.repairing) {
        // Cache was cleared or is incomplete while the worker is still registered: download it again.
        report.repairing = true;
        show('checking', 'OFFLINE: restoring cached game files…');
        worker.postMessage({ type: 'REPAIR' });
        for (let i = 0; i < 20; i++) {
            await new Promise((r) => setTimeout(r, 750));
            st = await askWorker(worker);
            if (st && st.cached >= st.expected) break;
        }
        report.repairing = false;
    }
    if (st && st.cached >= st.expected) show('ready', `OFFLINE READY ✓  (${st.cached} files cached · v${st.version.slice(0, 6)})`);
    else if (st) show('error', `OFFLINE INCOMPLETE — ${st.cached}/${st.expected} files cached; reconnect and reload`);
    else show('checking', 'OFFLINE: checking…');
}

export async function initOffline() {
    if (!('serviceWorker' in navigator)) { show('unavailable', 'OFFLINE MODE UNAVAILABLE — this browser has no service worker support'); return; }
    if (!window.isSecureContext) { show('unavailable', 'OFFLINE MODE UNAVAILABLE — needs HTTPS or localhost'); return; }

    // Debug escape hatch: open the game with ?nosw to remove the service worker and its caches.
    if (/[?&]nosw\b/.test(location.search)) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
        if (window.caches) await Promise.all((await caches.keys()).filter((k) => k.startsWith('ditw-app-')).map((k) => caches.delete(k)));
        show('unavailable', 'OFFLINE MODE DISABLED (?nosw) — service worker and cache removed');
        return;
    }

    try {
        show('checking', 'OFFLINE: caching game files…');
        const reg = await navigator.serviceWorker.register('sw.js');

        const watch = (w) => {
            if (!w) return;
            w.addEventListener('statechange', () => {
                if (w.state === 'activated') report(reg);
                else if (w.state === 'redundant' && !reg.active) show('error', 'OFFLINE SETUP FAILED — could not cache all game files; it will retry next time you are online');
            });
        };
        watch(reg.installing);
        reg.addEventListener('updatefound', () => {
            watch(reg.installing);
            if (reg.active) show('ready', 'OFFLINE READY ✓ — a newer version is downloading');
        });
        if (reg.waiting && navigator.serviceWorker.controller) show('ready', 'OFFLINE READY ✓ — update installed, applies after you close all game tabs');
        else if (reg.active) await report(reg);

        navigator.serviceWorker.ready.then(() => report(reg));
    } catch (err) {
        show('error', 'OFFLINE SETUP FAILED — ' + (err && err.message ? err.message : err));
    }
}
