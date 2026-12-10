// LanguageEngine.js — code runner for the DSA terminal.
//
// Only JavaScript has a genuine runtime in the browser, so ONLY JavaScript is executed.
// C, C++, Java and Python have no compiler/interpreter configured: selecting one of them never
// runs the code (not even as JavaScript) and reports "<language> ... is not configured" instead.
// (The transpile* helpers below are legacy and are intentionally NOT used by execute().)

// LanguageEngine.js — thin facade the terminal uses to run player code.
//
// Which languages can really run is decided by the runtime registry (js/runtimes/). Only a runtime
// whose state is READY executes anything; a language without one reports "<language> … is not
// configured" and runs NOTHING (never as JavaScript). Phase A: only JavaScript is registered as ready.
// (The transpile* helpers further down are legacy and are intentionally NOT used.)
import './runtimes/index.js';
import {
    getStatus, isReady, ensureReady, runCode, cancelAll, onStatusChange, readyLabels, labelFor,
    notConfiguredError, RuntimeState
} from './runtimes/RuntimeRegistry.js';
import { runInPage } from './runtimes/JavaScriptRuntime.js';
import { protectCode } from './runtimes/loopGuard.js';
import { CompileError } from './runtimes/errors.js';

export { RuntimeNotConfiguredError, RuntimeUnavailableError, CompileError, ExecutionTimeoutError, ExecutionCancelledError } from './runtimes/errors.js';
export { RuntimeState };

class LanguageEngine {
    // ---- availability (backed by the registry) ----
    static isConfigured(language) { return isReady(language); }
    static labelFor(language) { return labelFor(language); }
    static status(language) { return getStatus(language); }
    static ensureReady(language) { return ensureReady(language); }
    static onStatusChange(cb) { return onStatusChange(cb); }
    static availableLabels() { return readyLabels(); }
    static notConfiguredError(language) { return notConfiguredError(language); }
    static cancel() { cancelAll(); }

    static protectCode(code) { return protectCode(code); }

    // ---- Shared helpers for the typed (C-family) transpilers ----
    static TYPE_RE = '(?:unsigned\\s+)?(?:int|long|short|float|double|char|bool|boolean|void|auto|String|string|std::string)';

    // Remove `int main(...) {` ... matching last `}` (keeps the body as top-level code)
    static unwrapMain(code) {
        const m = code.match(/(?:public\s+static\s+)?(?:int|void)\s+main\s*\([^)]*\)\s*\{/);
        if (!m) return code;
        code = code.replace(m[0], '');
        const last = code.lastIndexOf('}');
        if (last !== -1) code = code.substring(0, last) + code.substring(last + 1);
        return code;
    }

    // `int add(int a, int b) {`  ->  `function add(a, b) {`
    static convertFunctions(code) {
        const re = new RegExp('(?:public\\s+|private\\s+)?(?:static\\s+)?' + this.TYPE_RE + '\\s+([a-zA-Z_][a-zA-Z0-9_]*)\\s*\\(([^)]*)\\)\\s*\\{', 'g');
        return code.replace(re, (m, name, params) => {
            const cleaned = params.split(',').map(p => {
                p = p.replace(/\[\s*\d*\s*\]/g, '').replace(/[*&]/g, ' ').trim();
                const parts = p.split(/\s+/);
                return parts[parts.length - 1] || '';
            }).filter(Boolean).join(', ');
            return `function ${name}(${cleaned}) {`;
        });
    }

    // Common type / array declaration clean-up shared by C, C++ and Java
    static convertDeclarations(code) {
        const T = this.TYPE_RE;
        // char s[] = "text";  ->  let s = "text";
        code = code.replace(new RegExp('\\b' + T + '\\s+([a-zA-Z_][a-zA-Z0-9_]*)\\s*\\[\\s*\\d*\\s*\\]\\s*=\\s*("(?:[^"\\\\]|\\\\.)*")\\s*;', 'g'), 'let $1 = $2;');
        // int a[] = {..};  int[] a = {..};  int[] a = new int[]{..};  ->  let a = [..];
        code = code.replace(new RegExp('\\b' + T + '\\s*(?:\\[\\s*\\])?\\s+([a-zA-Z_][a-zA-Z0-9_]*)\\s*(?:\\[\\s*\\d*\\s*\\])?\\s*=\\s*(?:new\\s+' + T + '\\s*\\[\\s*\\]\\s*)?\\{([\\s\\S]*?)\\}\\s*;', 'g'), 'let $1 = [$2];');
        // int a[10];  ->  let a = new Array(10).fill(0);
        code = code.replace(new RegExp('\\b' + T + '\\s+([a-zA-Z_][a-zA-Z0-9_]*)\\s*\\[\\s*(\\d+)\\s*\\]\\s*;', 'g'), 'let $1 = new Array($2).fill(0);');
        // new int[n]  ->  new Array(n).fill(0)
        code = code.replace(new RegExp('new\\s+' + T + '\\s*\\[\\s*([^\\]]+)\\s*\\]', 'g'), 'new Array($1).fill(0)');
        // int[] x / String[] x  ->  let x
        code = code.replace(new RegExp('\\b' + T + '\\s*\\[\\s*\\]\\s*', 'g'), 'let ');
        // plain types -> let
        code = code.replace(new RegExp('\\b' + T + '\\b', 'g'), 'let');
        return code;
    }

    static transpilePython(pythonCode) {
        let lines = pythonCode.split('\n');
        let jsLines = [];
        let indentStack = [0];
        let declaredVars = new Set();

        for (let rawLine of lines) {
            let line = rawLine;

            // Handle comments
            if (line.trim().startsWith('#')) {
                jsLines.push('// ' + line.trim().substring(1));
                continue;
            }
            if (line.includes('#') && !line.includes('"#') && !line.includes("'#")) {
                let parts = line.split('#');
                line = parts[0] + '// ' + parts.slice(1).join('#');
            }

            // Measure indentation
            let indent = rawLine.search(/\S/);
            if (indent === -1) {
                jsLines.push('');
                continue;
            }

            while (indent < indentStack[indentStack.length - 1]) {
                indentStack.pop();
                jsLines.push('}');
            }

            let trimmed = line.trim();

            // Convert Python boolean & null constants
            trimmed = trimmed.replace(/\bTrue\b/g, 'true')
                             .replace(/\bFalse\b/g, 'false')
                             .replace(/\bNone\b/g, 'null');

            // Membership tests outside of for-loops: `x not in y` / `x in y`
            if (!trimmed.startsWith('for ')) {
                trimmed = trimmed.replace(/([\w'"\.\[\]]+)\s+not\s+in\s+([\w'"\.\[\]]+)/g, '!$2.includes($1)');
                trimmed = trimmed.replace(/([\w'"\.\[\]]+)\s+in\s+([\w'"\.\[\]]+)/g, '$2.includes($1)');
            }

            // Convert logical operators
            trimmed = trimmed.replace(/\band\b/g, '&&')
                             .replace(/\bor\b/g, '||')
                             .replace(/\bnot\b/g, '!');

            // Convert print statements
            trimmed = trimmed.replace(/print\((.*?)\)/g, 'console.log($1)');

            // Convert len(x) to x.length
            trimmed = trimmed.replace(/len\(([^)]+)\)/g, '($1).length');

            // sorted(x) / x.sort() / pop(0) -> numeric-safe JS equivalents
            trimmed = trimmed.replace(/sorted\(([^,)]+),\s*reverse\s*=\s*True\)/g, '[...$1].sort((a, b) => b - a)')
                             .replace(/sorted\(([^,)]+),\s*reverse\s*=\s*true\)/g, '[...$1].sort((a, b) => b - a)')
                             .replace(/sorted\(([^,)]+)\)/g, '[...$1].sort((a, b) => a - b)')
                             .replace(/\.sort\(reverse\s*=\s*[Tt]rue\)/g, '.sort((a, b) => b - a)')
                             .replace(/\.sort\(\)/g, '.sort((a, b) => a - b)')
                             .replace(/\.pop\(0\)/g, '.shift()');

            // Convert append(x) to push(x)
            trimmed = trimmed.replace(/\.append\((.*?)\)/g, '.push($1)');

            // Convert range loops
            if (trimmed.startsWith('for ') && trimmed.includes(' in range(') && trimmed.endsWith(':')) {
                let match = trimmed.match(/for\s+([a-zA-Z0-9_]+)\s+in\s+range\((.*?)\):/);
                if (match) {
                    let varName = match[1];
                    let args = match[2].split(',').map(s => s.trim());
                    let start = args.length > 1 ? args[0] : '0';
                    let end = args.length > 1 ? args[1] : args[0];
                    let step = args.length > 2 ? args[2] : '1';
                    declaredVars.add(varName);
                    trimmed = `for (let ${varName} = ${start}; ${varName} < ${end}; ${varName} += ${step}) {`;
                    indentStack.push(indent + 4);
                }
            }
            // Convert list iteration loops: for item in items:
            else if (trimmed.startsWith('for ') && trimmed.includes(' in ') && trimmed.endsWith(':')) {
                let match = trimmed.match(/for\s+([a-zA-Z0-9_]+)\s+in\s+([^:]+):/);
                if (match) {
                    let varName = match[1];
                    let listName = match[2].trim();
                    declaredVars.add(varName);
                    trimmed = `for (let ${varName} of ${listName}) {`;
                    indentStack.push(indent + 4);
                }
            }
            // Convert while loop: while condition:
            else if (trimmed.startsWith('while ') && trimmed.endsWith(':')) {
                let cond = trimmed.substring(6, trimmed.length - 1).trim();
                trimmed = `while (${cond}) {`;
                indentStack.push(indent + 4);
            }
            // Convert function definitions: def func(args):
            else if (trimmed.startsWith('def ') && trimmed.endsWith(':')) {
                let funcDef = trimmed.substring(4, trimmed.length - 1).trim();
                trimmed = `function ${funcDef} {`;
                indentStack.push(indent + 4);
            }
            // Convert if / elif / else:
            else if (trimmed.startsWith('if ') && trimmed.endsWith(':')) {
                let cond = trimmed.substring(3, trimmed.length - 1).trim();
                trimmed = `if (${cond}) {`;
                indentStack.push(indent + 4);
            } else if (trimmed.startsWith('elif ') && trimmed.endsWith(':')) {
                let cond = trimmed.substring(5, trimmed.length - 1).trim();
                if (jsLines[jsLines.length - 1] === '}') jsLines.pop();   // dedent already closed the if-block
                trimmed = `} else if (${cond}) {`;
                indentStack.push(indent + 4);
            } else if (trimmed === 'else:') {
                if (jsLines[jsLines.length - 1] === '}') jsLines.pop();
                trimmed = `} else {`;
                indentStack.push(indent + 4);
            } else {
                // Regular assignment or statement
                if (!trimmed.endsWith('{') && !trimmed.endsWith('}') && !trimmed.endsWith(';')) {
                    let assignMatch = trimmed.match(/^([a-zA-Z0-9_]+)\s*=/);
                    if (assignMatch) {
                        let varName = assignMatch[1];
                        if (!declaredVars.has(varName) && !trimmed.startsWith('let ') && !trimmed.startsWith('const ') && !trimmed.startsWith('var ')) {
                            declaredVars.add(varName);
                            trimmed = 'let ' + trimmed;
                        }
                    }
                    trimmed += ';';
                }
            }

            jsLines.push(trimmed);
        }

        while (indentStack.length > 1) {
            indentStack.pop();
            jsLines.push('}');
        }

        return jsLines.join('\n');
    }

    static transpileC(cCode) {
        let code = cCode;
        // Strip #include headers
        code = code.replace(/#include\s*<.*?>/g, '');
        code = code.replace(/#include\s*".*?"/g, '');

        // printf("fmt", args) -> console.log(args)
        code = code.replace(/printf\s*\(\s*"([^"]*)"\s*(,\s*[\s\S]*?)?\)\s*;/g, (match, fmt, args) => {
            if (!args) return `console.log("${fmt.replace(/\\n/g, '')}");`;
            return `console.log(${args.substring(1).trim()});`;
        });

        // strlen(x) -> x.length
        code = code.replace(/\bstrlen\s*\(\s*([a-zA-Z0-9_]+)\s*\)/g, '$1.length');
        // sizeof(arr)/sizeof(arr[0]) -> arr.length
        code = code.replace(/sizeof\s*\(\s*([a-zA-Z0-9_]+)\s*\)\s*\/\s*sizeof\s*\([^)]+\)/g, '$1.length');

        // return 0 inside main is meaningless here
        code = code.replace(/return\s+0\s*;/g, '// return 0;');

        code = this.unwrapMain(code);
        code = this.convertFunctions(code);
        code = this.convertDeclarations(code);
        return code;
    }

    static transpileCpp(cppCode) {
        let code = cppCode;
        // Strip headers & using namespace std;
        code = code.replace(/#include\s*<.*?>/g, '');
        code = code.replace(/using\s+namespace\s+std\s*;/g, '');

        code = code.replace(/return\s+0\s*;/g, '// return 0;');

        // cout << a << b << endl;  ->  console.log(a + b);
        code = code.replace(/(std::)?cout\s*<<\s*([\s\S]*?);/g, (match, p1, expr) => {
            let parts = expr.split('<<').map(s => s.trim()).filter(s => s !== 'endl' && s !== 'std::endl');
            return `console.log(${parts.join(' + ')});`;
        });

        // vector<T> v = {..};  vector<T> v = other;  vector<T> v;
        code = code.replace(/(?:std::)?vector\s*<\s*[a-zA-Z0-9_:]+\s*>\s*([a-zA-Z0-9_]+)\s*=\s*\{([\s\S]*?)\}\s*;/g, 'let $1 = [$2];');
        code = code.replace(/(?:std::)?vector\s*<\s*[a-zA-Z0-9_:]+\s*>\s*([a-zA-Z0-9_]+)\s*=\s*/g, 'let $1 = ');
        code = code.replace(/(?:std::)?vector\s*<\s*[a-zA-Z0-9_:]+\s*>\s*([a-zA-Z0-9_]+)\s*;/g, 'let $1 = [];');

        // Vector / string methods
        code = code.replace(/\.push_back\(/g, '.push(');
        code = code.replace(/\.pop_back\(\)/g, '.pop()');
        code = code.replace(/\.(size|length)\(\)/g, '.length');
        code = code.replace(/\b([a-zA-Z0-9_]+)\.front\(\)/g, '$1[0]');
        code = code.replace(/\b([a-zA-Z0-9_]+)\.back\(\)/g, '$1[$1.length - 1]');
        // std::sort(v.begin(), v.end()) -> numeric ascending sort; with greater<int>() -> descending
        code = code.replace(/(?:std::)?sort\s*\(\s*([a-zA-Z0-9_]+)\.begin\(\)\s*,\s*\1\.end\(\)\s*,\s*(?:std::)?greater\s*<[^>]*>\s*\(\)\s*\)/g, '$1.sort((a, b) => b - a)');
        code = code.replace(/(?:std::)?sort\s*\(\s*([a-zA-Z0-9_]+)\.begin\(\)\s*,\s*\1\.end\(\)\s*\)/g, '$1.sort((a, b) => a - b)');

        // Range-based for: for (int val : readings) / for (auto& c : s)
        code = code.replace(/for\s*\(\s*(?:const\s+)?(?:[a-zA-Z0-9_:]+)\s*&?\s*([a-zA-Z0-9_]+)\s*:\s*([a-zA-Z0-9_]+)\s*\)/g, 'for (let $1 of $2)');

        code = this.unwrapMain(code);
        code = this.convertFunctions(code);
        code = this.convertDeclarations(code);
        return code;
    }

    static transpileJava(javaCode) {
        let code = javaCode;

        // Imports / package lines
        code = code.replace(/^\s*(import|package)\s+[^;]+;\s*$/gm, '');

        // Strip `public class X {` and its closing brace
        let strippedClass = false;
        if (/(?:public\s+)?class\s+[a-zA-Z0-9_]+\s*\{/.test(code)) {
            code = code.replace(/(?:public\s+)?class\s+[a-zA-Z0-9_]+\s*\{/, '');
            strippedClass = true;
        }
        code = this.unwrapMain(code);
        if (strippedClass) {
            const last = code.lastIndexOf('}');
            if (last !== -1) code = code.substring(0, last) + code.substring(last + 1);
        }

        // Enhanced for: for (int v : readings) / for (char c : s.toCharArray())
        code = code.replace(/for\s*\(\s*(?:final\s+)?[a-zA-Z0-9_<>\[\]]+\s+([a-zA-Z0-9_]+)\s*:\s*([a-zA-Z0-9_.()]+?)\s*\)/g, (m, v, arr) => `for (let ${v} of ${arr.replace(/\.toCharArray\(\)/, '')})`);

        // Output
        code = code.replace(/System\.out\.println?\s*\((.*?)\)\s*;/g, 'console.log($1);');

        // Collections / strings / arrays helpers
        code = code.replace(/Arrays\.sort\s*\(\s*([a-zA-Z0-9_]+)\s*\)/g, '$1.sort((a, b) => a - b)');
        code = code.replace(/Collections\.sort\s*\(\s*([a-zA-Z0-9_]+)\s*\)/g, '$1.sort((a, b) => a - b)');
        code = code.replace(/\.charAt\(\s*([^)]+?)\s*\)/g, '[$1]');
        code = code.replace(/\.(size|length)\(\)/g, '.length');
        code = code.replace(/\.add\(/g, '.push(');
        code = code.replace(/\.equals\(/g, ' === (');
        code = code.replace(/\bnew\s+ArrayList\s*<[^>]*>\s*\(\s*\)/g, '[]');
        code = code.replace(/\b(?:List|ArrayList)\s*<[^>]*>\s+/g, 'let ');

        code = this.convertFunctions(code);
        code = this.convertDeclarations(code);
        code = code.replace(/\bvar\b/g, 'let');
        return code;
    }

    // Asynchronous entry point used by the terminal: runs the code with the SELECTED language's own
    // runtime (JavaScript → isolated Worker with a hard timeout). Resolves with the program's `result`.
    static async executeAsync(language, rawCode, worldProxy = {}, customConsole = console, options = {}) {
        const out = await runCode(language, { code: rawCode, world: worldProxy, console: customConsole, ...options });
        return out.value;
    }

    // Synchronous in-page JavaScript runner (kept for compatibility / tests). JavaScript only.
    static execute(language, rawCode, worldProxy = {}, customConsole = console) {
        if (language !== 'javascript' || !isReady(language)) throw notConfiguredError(language);
        const code = String(rawCode == null ? '' : rawCode);
        if (!code.trim()) throw new CompileError('Nothing to run — the editor is empty.');
        return runInPage(code, worldProxy, customConsole);
    }
}

export default LanguageEngine;
