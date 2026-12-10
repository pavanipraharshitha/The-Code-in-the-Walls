// errors.js — typed errors shared by the runtime registry, runtimes and the terminal UI.

// The selected language has no runtime installed in this build. Not a bug in the player's code.
export class RuntimeNotConfiguredError extends Error {
    constructor(language, label = String(language), tool = 'compiler', available = []) {
        const hint = available.length
            ? ` Only ${available.join(' / ')} can be run in this build — switch the language to ${available.join(' or ')}.`
            : '';
        super(`${label} ${tool} is not configured.${hint}`);
        this.name = 'RuntimeNotConfiguredError';
        this.language = language;
    }
}

// A runtime exists but cannot run right now (still loading, failed to load, blocked by the browser…).
export class RuntimeUnavailableError extends Error {
    constructor(language, label, status = {}) {
        super(`${label} runtime is ${status.state === 'loading' ? 'still loading' : 'unavailable'}${status.message ? ': ' + status.message : '.'}`);
        this.name = 'RuntimeUnavailableError';
        this.language = language;
        this.status = status;
    }
}

// The code does not compile (syntax error) or there is nothing to run.
export class CompileError extends Error {
    constructor(message) { super(message); this.name = 'CompileError'; }
}

// The program exceeded its time limit and was stopped.
export class ExecutionTimeoutError extends Error {
    constructor(ms) {
        super(`EXECUTION TIMEOUT: the program ran longer than ${(ms / 1000).toFixed(ms % 1000 ? 1 : 0)}s and was stopped.`);
        this.name = 'ExecutionTimeoutError';
    }
}

// The run was cancelled (terminal closed / language changed). Callers should ignore it.
export class ExecutionCancelledError extends Error {
    constructor() { super('Execution cancelled.'); this.name = 'ExecutionCancelledError'; }
}
