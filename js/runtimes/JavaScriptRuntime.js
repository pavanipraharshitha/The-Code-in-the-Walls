// JavaScriptRuntime.js — runs player JavaScript.
//
// Preferred path: a throw-away module Worker per run (no access to the page, the DOM or the game state;
// network APIs removed; hard time limit via worker.terminate()). If Workers are unavailable (file://, old
// browser, bundled single-file build, blocked worker script) it falls back to the original in-page
// runner (same loop guard) — still JavaScript only, never another language.
import { protectCode } from './loopGuard.js';
import { CompileError, ExecutionTimeoutError, ExecutionCancelledError } from './errors.js';
import { RuntimeState } from './RuntimeRegistry.js';

const DEFAULT_TIMEOUT_MS = 3000;     // hard stop (the loop guard still stops loops after 1.5 s)
const WORKER_BOOT_MS = 4000;         // the worker must report in within this time or we fall back
let workerBroken = false;            // set once Workers prove unusable in this page
let current = null;                  // the in-flight worker run, for cancel()

class WorkerUnavailable extends Error {}

// ---------------------------------------------------------------- in-page fallback (original behaviour)
export function runInPage(code, world = {}, con = console) {
    try { new Function('world', 'console', code); }
    catch (err) { if (err instanceof SyntaxError) throw new CompileError(err.message); throw err; }
    let fn;
    try {
        fn = new Function('world', 'console', protectCode(code) + '\n return (typeof result !== "undefined") ? result : (world && world.result);');
    } catch (err) { if (err instanceof SyntaxError) throw new CompileError(err.message); throw err; }
    return fn(world, con);
}

// ---------------------------------------------------------------- Worker path
function randomNonce() {
    const a = new Uint32Array(4);
    (globalThis.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 2 ** 32); });
    return Array.from(a, (n) => n.toString(16)).join('');
}

function runInWorker(code, timeoutMs, con) {
    return new Promise((resolve, reject) => {
        let worker;
        try {
            worker = new Worker(new URL('./js-worker.js', import.meta.url), { type: 'module' });
        } catch (e) {
            reject(new WorkerUnavailable(e && e.message)); return;
        }
        const nonce = randomNonce();
        let settled = false, started = false, timer = null;
        const finish = (fn, value) => {
            if (settled) return;
            settled = true; clearTimeout(timer); current = null;
            try { worker.terminate(); } catch (e) { /* already gone */ }
            fn(value);
        };
        current = { cancel: () => finish(reject, new ExecutionCancelledError()) };
        timer = setTimeout(() => finish(reject, started ? new ExecutionTimeoutError(timeoutMs) : new WorkerUnavailable('worker did not start')), WORKER_BOOT_MS);

        worker.onerror = (ev) => {
            if (ev && ev.preventDefault) ev.preventDefault();
            finish(reject, started ? new Error('The code runner stopped unexpectedly.') : new WorkerUnavailable(ev && ev.message));
        };
        worker.onmessage = (ev) => {
            const m = ev.data;
            if (!m || m.nonce !== nonce) return;            // ignore anything not sent by our own worker code
            if (m.type === 'started') {                      // user code is about to run: start the real time limit
                started = true; clearTimeout(timer);
                timer = setTimeout(() => finish(reject, new ExecutionTimeoutError(timeoutMs)), timeoutMs);
                return;
            }
            if (m.type !== 'done') return;
            if (m.ok) {
                (m.logs || []).forEach((l) => { const f = con && con[l.level]; if (typeof f === 'function') f.call(con, l.text); });
                finish(resolve, { value: m.value });
            } else {
                (m.logs || []).forEach((l) => { const f = con && con[l.level]; if (typeof f === 'function') f.call(con, l.text); });
                const e = m.error || {};
                if (e.kind === 'compile') finish(reject, new CompileError(e.message));
                else { const err = new Error(e.message || 'Error'); err.name = e.name || 'Error'; finish(reject, err); }
            }
        };
        worker.postMessage({ type: 'run', nonce, code });
    });
}

// ---------------------------------------------------------------- runtime definition
export const javascriptRuntime = {
    id: 'javascript',
    label: 'JavaScript',
    tool: 'engine',
    initialState: RuntimeState.READY,

    async check() {
        const canWorker = typeof Worker !== 'undefined' && !workerBroken;
        return { state: RuntimeState.READY, message: canWorker ? 'Isolated Worker' : 'In-page engine (Workers unavailable)' };
    },

    async run({ code, world = {}, console: con = console, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
        const src = String(code == null ? '' : code);
        if (!src.trim()) throw new CompileError('Nothing to run — the editor is empty.');

        // A world object with members can't be sent to a Worker; every current challenge passes {}.
        const needsPage = world && Object.keys(world).length > 0;
        if (!needsPage && !workerBroken && typeof Worker !== 'undefined') {
            try {
                return await runInWorker(src, timeoutMs, con);
            } catch (err) {
                if (!(err instanceof WorkerUnavailable)) throw err;
                workerBroken = true;                           // fall through to the in-page runner
            }
        }
        return { value: runInPage(src, world, con) };
    },

    cancel() { if (current) current.cancel(); }
};

export const javascriptRuntimeInfo = () => ({ workerBroken });
