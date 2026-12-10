// js-worker.js — sandbox for ONE run of player JavaScript (a fresh worker is created per run).
// No DOM and no game objects exist here. Network / storage APIs are removed before user code runs,
// and results are posted with a one-time nonce, so user code cannot fake a "success" message.
import { protectCode } from './loopGuard.js';

const post = self.postMessage.bind(self);   // captured before the globals are locked
const clone = (v) => { try { structuredClone(v); return v; } catch (e) { return String(v); } };
const fmt = (a) => {
    if (typeof a === 'object' && a !== null) { try { return JSON.stringify(a); } catch (e) { return String(a); } }
    return String(a);
};

const LOCKED = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'indexedDB', 'caches',
    'BroadcastChannel', 'Worker', 'SharedWorker', 'importScripts', 'postMessage', 'close'];
function lockGlobals() {
    for (const name of LOCKED) {
        try { Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false }); } catch (e) { /* not present */ }
    }
}

let used = false;
self.onmessage = (ev) => {
    const msg = ev.data || {};
    if (msg.type !== 'run' || used) return;
    used = true;
    const nonce = msg.nonce;
    const code = String(msg.code == null ? '' : msg.code);

    const logs = [];
    const MAX_LOGS = 200, MAX_LEN = 2000;
    const add = (level) => (...args) => {
        if (logs.length < MAX_LOGS) logs.push({ level, text: args.map(fmt).join(' ').slice(0, MAX_LEN) });
    };
    const con = { log: add('log'), info: add('info'), warn: add('warn'), error: add('error') };

    const fail = (kind, name, message) => post({ type: 'done', nonce, ok: false, logs, error: { kind, name, message } });

    self.onmessage = null;
    lockGlobals();
    post({ type: 'started', nonce });

    try {
        try { new Function('world', 'console', code); }                       // compile check (parse only)
        catch (err) { if (err instanceof SyntaxError) return fail('compile', 'SyntaxError', err.message); throw err; }

        let fn;
        try { fn = new Function('world', 'console', protectCode(code) + '\n return (typeof result !== "undefined") ? result : (world && world.result);'); }
        catch (err) { if (err instanceof SyntaxError) return fail('compile', 'SyntaxError', err.message); throw err; }

        const value = fn({}, con);
        post({ type: 'done', nonce, ok: true, logs, value: clone(value) });
    } catch (err) {
        fail('runtime', err && err.name ? err.name : 'Error', err && err.message !== undefined ? String(err.message) : String(err));
    }
};
