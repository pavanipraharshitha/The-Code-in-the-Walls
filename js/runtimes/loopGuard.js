// loopGuard.js — loop / timeout protection for player JavaScript.
// Moved out of LanguageEngine unchanged so the in-page runner and the Worker share one copy.
// Every loop gets a check: more than 3000 total iterations or 1.5 s of run time throws LOOP LIMIT EXCEEDED.

export function protectCode(code) {
    const header = `
        let __loopGuard = 0;
        const __startTime = performance.now();
        const __checkLoop = () => {
            if (++__loopGuard > 3000 || performance.now() - __startTime > 1500) {
                throw new Error("LOOP LIMIT EXCEEDED: Execution timeout or infinite loop detected.");
            }
        };
    `;

    // A parenthesised header (up to 3 nesting levels) that can never run across a '{' or '}'.
    const P = '\\((?:[^(){}]|\\((?:[^(){}]|\\((?:[^(){}])*\\))*\\))*\\)';
    const blockLoops = new RegExp('((?:while|for)\\s*' + P + '\\s*\\{|do\\s*\\{)', 'g');
    let transformed = code.replace(blockLoops, "$1 __checkLoop(); ");
    // brace-less single-statement loops: for (...) stmt;
    const inlineLoops = new RegExp('((?:while|for)\\s*' + P + ')\\s*([^{;\\s][^;]*;)', 'g');
    transformed = transformed.replace(inlineLoops, "$1 { __checkLoop(); $2 }");
    // empty-bodied loops: `while (cond);` / `for (;;);`  (but not the tail of `do { } while (cond);`)
    const emptyLoops = new RegExp('((?:while|for)\\s*' + P + ')\\s*;', 'g');
    transformed = transformed.replace(emptyLoops, (m, head, offset, str) => {
        const before = str.slice(0, offset).trimEnd();
        if (before.endsWith('}') || before.endsWith('__checkLoop();')) return m;   // do-while tail / already guarded
        return head + ' { __checkLoop(); }';
    });

    return header + transformed;
}
