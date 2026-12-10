// RuntimeRegistry.js — the single place that knows which languages can really run.
//
// A runtime is a plain object:
//   { id, label, tool: 'engine'|'interpreter'|'compiler',
//     initialState,                       // RuntimeState value before the first check
//     check()  -> Promise<{state, message}>,   // is it usable right now? (cheap; may inspect caches)
//     load?(onProgress) -> Promise<void>,      // optional: download / initialise (future language packs)
//     run(request) -> Promise<{ value, ... }>, // request: { code, world, console, timeoutMs, stdin? }
//     cancel?() }                              // optional: stop an in-flight run
//
// A language is playable ONLY when its state is READY. Nothing here ever falls back to another
// language: asking for an id without a ready runtime throws, it never runs the code some other way.
import { RuntimeNotConfiguredError, RuntimeUnavailableError } from './errors.js';

export const RuntimeState = Object.freeze({
    READY: 'ready',                 // can run now
    LOADING: 'loading',             // downloading / initialising
    NOT_INSTALLED: 'not_installed', // no runtime configured (or its pack was not downloaded)
    UNAVAILABLE: 'unavailable',     // the browser cannot run it (blocked, unsupported)
    ERROR: 'error'                  // loading failed
});

const runtimes = new Map();
const statuses = new Map();
const inflightLoads = new Map();
const listeners = new Set();

function setStatus(id, status) {
    const prev = statuses.get(id);
    statuses.set(id, status);
    if (!prev || prev.state !== status.state || prev.message !== status.message || prev.progress !== status.progress) {
        listeners.forEach((cb) => { try { cb(id, status); } catch (e) { /* a bad listener must not break the registry */ } });
    }
}

export function registerRuntime(def) {
    if (!def || !def.id || !def.label || typeof def.run !== 'function') throw new Error('registerRuntime: id, label and run() are required');
    runtimes.set(def.id, { tool: 'compiler', initialState: RuntimeState.NOT_INSTALLED, ...def });
    setStatus(def.id, { state: def.initialState || RuntimeState.NOT_INSTALLED, message: def.initialMessage || '' });
}

export const getRuntime = (id) => runtimes.get(id) || null;
export const listRuntimes = () => Array.from(runtimes.values());
export const labelFor = (id) => (runtimes.get(id) ? runtimes.get(id).label : String(id));

export function getStatus(id) {
    return statuses.get(id) || { state: RuntimeState.UNAVAILABLE, message: `No runtime is registered for "${id}".` };
}
export const isReady = (id) => getStatus(id).state === RuntimeState.READY;
export const readyLabels = () => listRuntimes().filter((r) => isReady(r.id)).map((r) => r.label);

export function onStatusChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
}

export function notConfiguredError(id) {
    const def = runtimes.get(id);
    return new RuntimeNotConfiguredError(id, def ? def.label : String(id), def ? def.tool : 'compiler', readyLabels());
}

export async function checkRuntime(id) {
    const def = runtimes.get(id);
    if (!def) return getStatus(id);
    if (typeof def.check === 'function') {
        try {
            const s = await def.check();
            // never let a check demote a runtime that is mid-load
            if (!(inflightLoads.has(id) && s.state !== RuntimeState.READY)) setStatus(id, { message: '', ...s });
        } catch (e) {
            setStatus(id, { state: RuntimeState.ERROR, message: e && e.message ? e.message : String(e) });
        }
    }
    return getStatus(id);
}

// Make a runtime ready if it can be (runs its optional load()); otherwise report why not. Never throws.
export async function ensureReady(id) {
    const def = runtimes.get(id);
    if (!def) return getStatus(id);
    if (isReady(id)) return getStatus(id);
    if (inflightLoads.has(id)) return inflightLoads.get(id);

    let status = await checkRuntime(id);
    if (status.state === RuntimeState.NOT_INSTALLED && typeof def.load === 'function') {
        const p = (async () => {
            setStatus(id, { state: RuntimeState.LOADING, message: 'Loading…', progress: 0 });
            try {
                await def.load((progress, message) => setStatus(id, { state: RuntimeState.LOADING, message: message || 'Loading…', progress }));
                inflightLoads.delete(id);
                return await checkRuntime(id);
            } catch (e) {
                inflightLoads.delete(id);
                setStatus(id, { state: RuntimeState.ERROR, message: e && e.message ? e.message : String(e) });
                return getStatus(id);
            }
        })();
        inflightLoads.set(id, p);
        return p;
    }
    return status;
}

// Run code with the runtime registered for `id`. Throws RuntimeNotConfiguredError / RuntimeUnavailableError
// when it is not ready — it never runs the code with a different runtime.
export async function runCode(id, request) {
    const status = await ensureReady(id);
    if (status.state !== RuntimeState.READY) {
        throw status.state === RuntimeState.NOT_INSTALLED
            ? notConfiguredError(id)
            : new RuntimeUnavailableError(id, labelFor(id), status);
    }
    return runtimes.get(id).run(request);
}

export function cancelAll() {
    runtimes.forEach((def) => { try { if (typeof def.cancel === 'function') def.cancel(); } catch (e) { /* ignore */ } });
}
