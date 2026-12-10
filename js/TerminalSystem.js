import LanguageEngine, { RuntimeNotConfiguredError, RuntimeUnavailableError, ExecutionTimeoutError, ExecutionCancelledError, CompileError, RuntimeState } from './LanguageEngine.js';

const INDENT = '    ';   // 4 spaces
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CLOSERS = { '{': '}', '(': ')', '[': ']' };

class TerminalSystem {
    constructor() {
        this.overlay = document.getElementById('terminal-overlay');
        this.editor = document.getElementById('terminal-editor');
        this.output = document.getElementById('terminal-output');
        this.description = document.getElementById('terminal-description');
        this.runBtn = document.getElementById('run-code');
        this.closeBtn = document.getElementById('close-terminal');
        this.solveBtn = document.getElementById('mark-solved');
        this.langSelect = document.getElementById('language-select');
        this.gutter = document.getElementById('terminal-gutter');
        
        this.currentPuzzle = null;
        this.isActive = false;
        this.selectedLanguage = this.langSelect ? this.langSelect.value : 'javascript';

        this.closeBtn.onclick = () => this.hide();
        this.runBtn.onclick = () => this.evaluate();
        if (this.solveBtn) this.solveBtn.onclick = () => this.markSolved();

        if (this.langSelect) {
            // Be upfront about which languages can really run (kept current as runtimes load / fail).
            Array.from(this.langSelect.options).forEach((opt) => { opt.dataset.label = opt.textContent.replace(/ \(.*\)$/, ''); });
            this.refreshLanguageOptions();
            LanguageEngine.onStatusChange((id) => this.onRuntimeStatus(id));
            this.langSelect.onchange = () => {
                this.selectedLanguage = this.langSelect.value;
                this.cancelRun();
                this.updateTemplateForSelectedLanguage();
                this.output.innerHTML = '';
                this.showLanguageNotice();
            };
        }

        // Support ESC key closing and Tab indentation in editor
        document.addEventListener('keydown', (e) => {
            if (this.isActive && e.key === 'Escape') {
                this.hide();
            }
        });

        this.setupEditor();
    }

    // ---------------------------------------------------------------- editor niceties
    setupEditor() {
        const ed = this.editor;
        ed.setAttribute('wrap', 'off');
        ed.setAttribute('autocomplete', 'off');
        ed.setAttribute('autocapitalize', 'off');
        ed.setAttribute('autocorrect', 'off');
        ed.addEventListener('keydown', (e) => this.onEditorKey(e));
        ed.addEventListener('input', () => this.updateGutter());
        ed.addEventListener('scroll', () => { if (this.gutter) this.gutter.scrollTop = ed.scrollTop; });
    }

    updateGutter() {
        if (!this.gutter) return;
        const n = this.editor.value.split('\n').length;
        if (this._gutterLines !== n) {
            this._gutterLines = n;
            this.gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
        }
        this.gutter.scrollTop = this.editor.scrollTop;
    }

    // Replace [a, b) with text through the browser's edit stack when possible (keeps Ctrl+Z working).
    replaceRange(a, b, text) {
        const ed = this.editor;
        ed.focus();
        ed.setSelectionRange(a, b);
        let ok = false;
        try { ok = document.execCommand(text === '' ? 'delete' : 'insertText', false, text); } catch (e) { ok = false; }
        if (!ok) {
            ed.setRangeText(text, a, b, 'end');
            ed.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }

    onEditorKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
        const ed = this.editor;
        const v = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        const prefix = v.slice(lineStart, s);

        if (e.key === 'Tab') {
            e.preventDefault();
            const multiLine = v.slice(s, end).includes('\n');
            if (!multiLine && !e.shiftKey) {
                // single caret: jump to the next 4-column tab stop
                this.replaceRange(s, end, ' '.repeat(INDENT.length - (prefix.length % INDENT.length)));
                return;
            }
            // indent / outdent every selected line (or the current line for Shift+Tab)
            let blockEnd = end;
            if (end > s && v.charAt(end - 1) === '\n') blockEnd = end - 1;   // selection ends at a line start: skip that line
            const nl = v.indexOf('\n', blockEnd);
            const lineEnd = nl === -1 ? v.length : nl;
            const lines = v.slice(lineStart, lineEnd).split('\n');
            const out = lines.map((ln) => {
                if (!e.shiftKey) return ln.length ? INDENT + ln : ln;
                if (ln.startsWith(INDENT)) return ln.slice(INDENT.length);
                return ln.replace(/^ {1,3}|^\t/, '');
            }).join('\n');
            this.replaceRange(lineStart, lineEnd, out);
            ed.setSelectionRange(lineStart, lineStart + out.length);
            return;
        }

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            const indent = prefix.match(/^[ \t]*/)[0];
            const last = prefix.trimEnd().slice(-1);
            const opens = !!CLOSERS[last] || (this.selectedLanguage === 'python' && last === ':');
            const extra = opens ? INDENT : '';
            const next = v.charAt(end);
            if (CLOSERS[last] && CLOSERS[last] === next) {
                // {|}  ->  {\n    |\n}
                this.replaceRange(s, end, '\n' + indent + extra + '\n' + indent);
                const caret = s + 1 + indent.length + extra.length;
                ed.setSelectionRange(caret, caret);
            } else {
                this.replaceRange(s, end, '\n' + indent + extra);
            }
            this.updateGutter();
            return;
        }

        // Typing a closing brace on an indent-only line steps back one level.
        if ((e.key === '}' || e.key === ']' || e.key === ')') && s === end && prefix.length && /^ +$/.test(prefix)) {
            e.preventDefault();
            const n = Math.min(prefix.length, (prefix.length % INDENT.length) || INDENT.length);
            this.replaceRange(s - n, s, e.key);
            return;
        }

        // Backspace inside leading whitespace removes back to the previous tab stop.
        if (e.key === 'Backspace' && s === end && prefix.length > 1 && /^ +$/.test(prefix)) {
            e.preventDefault();
            const n = Math.min(prefix.length, (prefix.length % INDENT.length) || INDENT.length);
            this.replaceRange(s - n, s, '');
        }
    }

    refreshLanguageOptions() {
        if (!this.langSelect) return;
        const suffix = { [RuntimeState.NOT_INSTALLED]: ' (not configured)', [RuntimeState.LOADING]: ' (loading…)', [RuntimeState.ERROR]: ' (error)', [RuntimeState.UNAVAILABLE]: ' (unavailable)' };
        Array.from(this.langSelect.options).forEach((opt) => {
            opt.textContent = (opt.dataset.label || opt.value) + (suffix[LanguageEngine.status(opt.value).state] || '');
        });
    }

    onRuntimeStatus(id) {
        this.refreshLanguageOptions();
        if (id !== this.selectedLanguage || this.overlay.classList.contains('hidden') || this.running) return;
        if (LanguageEngine.status(id).state === RuntimeState.READY) {
            if (this.noticeShown) { this.output.innerHTML = ''; this.noticeShown = false; }
        } else {
            this.showLanguageNotice();
        }
    }

    // Shows why the selected language cannot run right now (not configured / loading / unavailable / error).
    showLanguageNotice() {
        const lang = this.selectedLanguage;
        const st = LanguageEngine.status(lang);
        const label = LanguageEngine.labelFor(lang);
        this.noticeShown = st.state !== RuntimeState.READY;
        if (st.state === RuntimeState.READY) return;
        let html;
        if (st.state === RuntimeState.NOT_INSTALLED) html = `<span class="warn-text">&#9888; ${esc(LanguageEngine.notConfiguredError(lang).message)}</span>`;
        else if (st.state === RuntimeState.LOADING) html = `<span class="warn-text">&#8987; Loading ${esc(label)} runtime… ${st.progress != null ? Math.round(st.progress * 100) + '%' : ''} ${esc(st.message || '')}</span>`;
        else if (st.state === RuntimeState.ERROR) html = `<span class="error-text">${esc(label)} runtime failed to load: ${esc(st.message || 'unknown error')}</span>`;
        else html = `<span class="warn-text">&#9888; ${esc(label)} runtime is unavailable${st.message ? ': ' + esc(st.message) : '.'}</span>`;
        this.output.innerHTML = html;
    }

    cancelRun() {
        this.runToken = (this.runToken || 0) + 1;      // any in-flight result is ignored from now on
        LanguageEngine.cancel();
        this.running = false;
        if (this.runBtn) this.runBtn.disabled = false;
    }

    updateTemplateForSelectedLanguage() {
        if (!this.currentPuzzle) return;
        const templates = this.currentPuzzle.templates || {};
        const code = templates[this.selectedLanguage] || this.currentPuzzle.initialCode || '';
        this.editor.value = code;
        this._gutterLines = -1;
        this.updateGutter();
    }

    show(puzzle) {
        this.currentPuzzle = puzzle;
        this.description.innerHTML = puzzle.description;

        // Problem-sheet questions have no auto-grader: run is just a scratchpad + a self-confirm button.
        const selfVerify = !!puzzle.selfVerify;
        this.solved = false;
        if (this.solveBtn) this.solveBtn.classList.toggle('hidden', !selfVerify);
        this.runBtn.textContent = selfVerify ? 'RUN CODE (SCRATCHPAD)' : 'EXECUTE / SOLVE ALGORITHM';

        if (this.langSelect) {
            this.langSelect.value = this.selectedLanguage;
        }
        
        this.updateTemplateForSelectedLanguage();
        this.output.innerHTML = '';
        this.showLanguageNotice();
        this.overlay.classList.remove('hidden');
        this.updateGutter();
        document.exitPointerLock();
        this.isActive = true;
    }

    hide() {
        this.cancelRun();
        this.overlay.classList.add('hidden');
        this.isActive = false;
        const puzzle = this.currentPuzzle;
        if (puzzle && typeof puzzle.onClose === 'function') puzzle.onClose();
    }

    // Problem-sheet questions: the player confirms their own solve.
    markSolved() {
        const puzzle = this.currentPuzzle;
        if (!this.isActive || !puzzle || !puzzle.selfVerify || this.solved) return;
        this.solved = true;
        this.output.innerHTML = `<span style="color:#00ff41; font-weight:bold;">${puzzle.successMessage || 'SUCCESS'}</span>`;
        setTimeout(() => {
            puzzle.onSuccess();
            this.hide();
        }, 1500);
    }

    async evaluate() {
        if (this.running) return;
        const rawCode = this.editor.value;
        const lang = this.selectedLanguage;
        const langName = LanguageEngine.labelFor(lang);

        // Strict language selection: run only with the selected language's own runtime.
        if (LanguageEngine.status(lang).state !== RuntimeState.READY) {
            this.showLanguageNotice();
            if (LanguageEngine.status(lang).state === RuntimeState.NOT_INSTALLED) {
                await LanguageEngine.ensureReady(lang);            // gives a downloadable runtime a chance to load
                this.showLanguageNotice();
            }
            if (LanguageEngine.status(lang).state !== RuntimeState.READY) return;
        }
        this.noticeShown = false;
        const token = this.runToken = (this.runToken || 0) + 1;
        this.running = true;
        this.runBtn.disabled = true;
        this.output.innerHTML = `Executing ${esc(langName)} code...`;

        try {
            const worldProxy = this.currentPuzzle.getProxy ? this.currentPuzzle.getProxy() : {};

            const logs = [];
            const maxLogs = 30;
            const fmt = (a) => {
                if (typeof a === 'object' && a !== null) { try { return JSON.stringify(a); } catch (e) { return String(a); } }
                return String(a);
            };
            const push = (html) => {
                if (logs.length < maxLogs) logs.push(html);
                else if (logs.length === maxLogs) logs.push('<span style="color:#888">[Output truncated - limit reached]</span>');
            };
            const customConsole = {
                log: (...args) => push(esc(args.map(fmt).join(' '))),
                info: (...args) => push(esc(args.map(fmt).join(' '))),
                warn: (...args) => push(esc(args.map(fmt).join(' '))),
                error: (...args) => push(`<span class="error-text">ERROR: ${esc(args.map(fmt).join(' '))}</span>`)
            };

            const result = await LanguageEngine.executeAsync(lang, rawCode, worldProxy, customConsole);
            if (token !== this.runToken) return;        // terminal closed / language changed while running
            this.running = false;
            this.runBtn.disabled = false;

            let logOutput = logs.join('<br>');
            if (!logOutput) {
                logOutput = result !== undefined ? `Evaluation result: ${esc(JSON.stringify(result))}` : 'Execution completed.';
            }
            this.output.innerHTML = logOutput;

            if (this.currentPuzzle.selfVerify) {
                this.output.innerHTML += '<br><br><span style="color:#7f95ad;">Sheet questions are not auto-checked. Compare the output with what you expect, then press MARK AS SOLVED.</span>';
                return;
            }
            
            if (this.currentPuzzle.validate(worldProxy, result)) {
                const successMsg = this.currentPuzzle.successMessage || 'SUCCESS';
                this.output.innerHTML += `<br><br><span style="color:#00ff41; font-weight:bold;">${successMsg}</span>`;
                setTimeout(() => {
                    this.currentPuzzle.onSuccess();
                    this.hide();
                }, 1500);
            } else {
                const failMsg = this.currentPuzzle.failMessage || 'CHALLENGE FAILED: Result did not meet requirements.';
                this.output.innerHTML += `<br><br><span class="error-text">${failMsg}</span>`;
            }
        } catch (err) {
            if (err instanceof ExecutionCancelledError || token !== this.runToken) return;
            this.running = false;
            this.runBtn.disabled = false;
            // Errors never reach the success path above.
            if (err instanceof RuntimeNotConfiguredError || err instanceof RuntimeUnavailableError) {
                this.output.innerHTML = `<span class="warn-text">&#9888; ${esc(err.message)}</span>`;
            } else if (err instanceof ExecutionTimeoutError) {
                this.output.innerHTML = `<span class="error-text">${esc(err.message)}</span>`;
            } else if (err instanceof CompileError || err instanceof SyntaxError) {
                this.output.innerHTML = `<span class="error-text">SYNTAX / COMPILATION ERROR [${esc(langName)}]: ${esc(err.message)}</span><br><span style="color:#7f95ad;">Nothing was executed. Fix the error and run again.</span>`;
            } else {
                this.output.innerHTML = `<span class="error-text">RUNTIME ERROR [${esc(langName)}] ${esc(err && err.name ? err.name : 'Error')}: ${esc(err && err.message ? err.message : err)}</span>`;
            }
        }
    }
}

export default TerminalSystem;
