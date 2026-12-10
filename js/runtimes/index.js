// index.js — registers the built-in runtimes. Future phases replace a placeholder by registering a real
// runtime under the same id (Phase B: python, Phase C: c / cpp, Phase D: java).
import { registerRuntime, RuntimeState } from './RuntimeRegistry.js';
import { javascriptRuntime } from './JavaScriptRuntime.js';
import { RuntimeNotConfiguredError } from './errors.js';

registerRuntime(javascriptRuntime);

// Placeholder: the language exists in the selector but has no compiler/interpreter yet.
// It can never execute anything.
function placeholder(id, label, tool) {
    return {
        id, label, tool,
        initialState: RuntimeState.NOT_INSTALLED,
        async check() { return { state: RuntimeState.NOT_INSTALLED, message: `${label} ${tool} is not configured.` }; },
        async run() { throw new RuntimeNotConfiguredError(id, label, tool); }
    };
}
[['python', 'Python', 'interpreter'], ['c', 'C', 'compiler'], ['cpp', 'C++', 'compiler'], ['java', 'Java', 'compiler']]
    .forEach(([id, label, tool]) => registerRuntime(placeholder(id, label, tool)));
