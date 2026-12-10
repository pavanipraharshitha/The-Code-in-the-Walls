// CustomSheet.js — Phase 2: "MY PROBLEM SHEET".
// A CSV (title, topic, difficulty, question) is read and validated entirely in the browser and
// kept in memory for the current page session only. Nothing is uploaded, stored on a server,
// or written to localStorage.

import { readSheetFile, ImportError } from './DocImport.js';
import { autoParseDocument } from './AutoClassify.js';

const REQUIRED_COLUMNS = ['title', 'topic', 'difficulty', 'question'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];

export const SHEET_LIMITS = {
    maxBytes: 1024 * 1024,   // 1 MB
    maxQuestions: 1000,
    maxTitle: 120,
    maxQuestion: 5000
};

export const NO_MATCH_MESSAGE = 'No questions available for this topic and difficulty.';

const TOPIC_LABELS = {
    arrays: 'ARRAYS', strings: 'STRINGS', searching: 'SEARCHING', sorting: 'SORTING',
    stack_queue: 'STACK / QUEUE', recursion: 'RECURSION', graphs: 'GRAPHS'
};

// Friendly spellings accepted in the "topic" column (compared with letters only, lower-case).
const TOPIC_ALIASES = {
    arrays: 'arrays', array: 'arrays',
    strings: 'strings', string: 'strings',
    searching: 'searching', search: 'searching',
    sorting: 'sorting', sort: 'sorting',
    stackqueue: 'stack_queue', stackandqueue: 'stack_queue', stacksqueues: 'stack_queue',
    stacksandqueues: 'stack_queue', stack: 'stack_queue', queue: 'stack_queue',
    recursion: 'recursion',
    graphs: 'graphs', graph: 'graphs'
};
const TOPIC_HELP = 'arrays, strings, searching, sorting, stack_queue, recursion, graphs';

function normalizeTopic(raw) {
    return TOPIC_ALIASES[String(raw).toLowerCase().replace(/[^a-z]/g, '')] || null;
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------- CSV parsing (RFC-4180 style: quotes, "" escapes, newlines inside quotes) ----------
function parseCsv(input) {
    let text = input;
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);   // BOM from Excel

    const rows = [];
    let row = [], field = '';
    let inQuotes = false, quoteStartLine = 1;
    let line = 1, rowLine = 1;

    const endField = () => { row.push(field); field = ''; };
    const endRow = () => { rows.push({ fields: row, line: rowLine }); row = []; };

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') { field += '"'; i++; }
                else inQuotes = false;
            } else {
                if (ch === '\n') line++;
                field += ch;
            }
            continue;
        }
        if (ch === '"') {
            if (field.trim() === '') { field = ''; inQuotes = true; quoteStartLine = line; }
            else return { error: `Line ${line}: a double quote appears in the middle of a value. Wrap the whole value in double quotes and write inner quotes as "".` };
        } else if (ch === ',') {
            endField();
        } else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && text[i + 1] === '\n') i++;
            endField(); endRow();
            line++; rowLine = line;
        } else {
            field += ch;
        }
    }
    if (inQuotes) return { error: `Line ${quoteStartLine}: a quoted value is never closed (missing closing double quote).` };
    if (field !== '' || row.length) { endField(); endRow(); }

    return { rows: rows.filter(r => r.fields.some(f => f.trim() !== '')) };   // skip blank lines
}

// ---------- Validation ----------
// Returns { ok: true, questions } or { ok: false, errors: [string, ...] }
export function parseSheet(text) {
    if (typeof text !== 'string' || text.trim() === '') {
        return { ok: false, errors: ['The file is empty.'] };
    }
    if (text.indexOf('\u0000') !== -1) {
        return { ok: false, errors: ['This does not look like a text CSV file (it contains binary data). Export your sheet as "CSV (UTF-8)".'] };
    }

    const parsed = parseCsv(text);
    if (parsed.error) return { ok: false, errors: ['Invalid CSV — ' + parsed.error] };
    if (!parsed.rows.length) return { ok: false, errors: ['The file is empty.'] };

    const header = parsed.rows[0].fields.map(h => h.trim().toLowerCase());
    const missing = REQUIRED_COLUMNS.filter(c => !header.includes(c));
    if (missing.length) {
        let msg = `Missing required column(s): ${missing.join(', ')}. The first row must contain: ${REQUIRED_COLUMNS.join(', ')}.`;
        msg += ` Found: ${header.filter(Boolean).join(', ') || '(nothing)'}.`;
        if (header.length === 1 && /[;\t|]/.test(parsed.rows[0].fields[0])) msg += ' Columns must be separated by commas (",").';
        return { ok: false, errors: [msg] };
    }
    const dupes = REQUIRED_COLUMNS.filter(c => header.indexOf(c) !== header.lastIndexOf(c));
    if (dupes.length) return { ok: false, errors: [`Duplicate column(s) in the header: ${dupes.join(', ')}.`] };

    const col = {};
    REQUIRED_COLUMNS.forEach(c => { col[c] = header.indexOf(c); });

    const dataRows = parsed.rows.slice(1);
    if (!dataRows.length) return { ok: false, errors: ['The sheet has a header row but no questions.'] };
    if (dataRows.length > SHEET_LIMITS.maxQuestions) {
        return { ok: false, errors: [`Too many questions (${dataRows.length}). The maximum is ${SHEET_LIMITS.maxQuestions}.`] };
    }

    const records = [];
    const errors = [];
    for (const r of dataRows) {
        const f = r.fields;
        if (f.length !== header.length) {
            errors.push(`Line ${r.line}: expected ${header.length} values but found ${f.length}. If a question contains commas, wrap it in double quotes.`);
            continue;
        }
        records.push({
            where: `Line ${r.line}: `,
            title: f[col.title], topic: f[col.topic], difficulty: f[col.difficulty], question: f[col.question]
        });
    }
    return validateRecords(records, errors);
}

// Shared by every file type: checks each record and returns { ok, questions } or { ok: false, errors }.
function validateRecords(records, errors = []) {
    const questions = [];
    for (const rec of records) {
        const title = String(rec.title || '').trim();
        const topicRaw = String(rec.topic || '').trim();
        const diffRaw = String(rec.difficulty || '').trim().toLowerCase();
        const question = String(rec.question || '').trim();
        const rowErrors = [];

        if (!title) rowErrors.push('title is missing or empty');
        else if (title.length > SHEET_LIMITS.maxTitle) rowErrors.push(`title is longer than ${SHEET_LIMITS.maxTitle} characters`);

        const topic = normalizeTopic(topicRaw);
        if (!topicRaw) rowErrors.push('topic is missing or empty');
        else if (!topic) rowErrors.push(`unknown topic "${topicRaw}" (use one of: ${TOPIC_HELP})`);

        if (!diffRaw) rowErrors.push('difficulty is missing or empty');
        else if (!DIFFICULTIES.includes(diffRaw)) rowErrors.push(`unknown difficulty "${String(rec.difficulty).trim()}" (use easy, medium or hard)`);

        if (!question) rowErrors.push('question is missing or empty');
        else if (question.length > SHEET_LIMITS.maxQuestion) rowErrors.push(`question is longer than ${SHEET_LIMITS.maxQuestion} characters`);

        if (rowErrors.length) { errors.push(rec.where + rowErrors.join('; ') + '.'); continue; }
        questions.push({ title, topic, difficulty: diffRaw, question });
    }
    if (questions.length + errors.length > SHEET_LIMITS.maxQuestions) {
        return { ok: false, errors: [`Too many questions (${questions.length + errors.length}). The maximum is ${SHEET_LIMITS.maxQuestions}.`] };
    }
    if (errors.length) return { ok: false, errors };
    return { ok: true, questions };
}

// ---------- Labelled-text format (PDF / DOCX / PPTX / TXT) ----------
//   Title: Two Sum
//   Topic: Arrays
//   Difficulty: Medium
//   Question: Given an array ... (may continue over several lines)
const LABEL_RE = /^\s*(?:[-*\u2022\u25AA\u25CF]\s+|\d+[.)]\s+)?(?:\*\*|__)?(title|topic|difficulty|question)(?:\*\*|__)?\s*[:\uFF1A]\s*(.*)$/i;

export const LABELLED_FORMAT_HELP =
    'Write each question as four labelled lines — "Title: …", "Topic: …", "Difficulty: …", "Question: …" — ' +
    'or put them in a table with the columns title, topic, difficulty, question.';

function parseLabelledBlocks(text) {
    const blocks = [];
    let cur = null, last = null;
    const push = () => { if (cur) blocks.push(cur); cur = null; last = null; };

    for (const raw of text.split(/\r\n|\r|\n/)) {
        const line = raw.replace(/\u00A0/g, ' ');
        const m = LABEL_RE.exec(line);
        if (m) {
            const label = m[1].toLowerCase();
            if (cur && cur[label] !== undefined && cur[label] !== '') push();   // a repeated label starts the next question
            if (!cur) cur = { title: '', topic: '', difficulty: '', question: '' };
            cur[label] = m[2].trim();
            last = label;
        } else if (cur && last === 'question') {
            cur.question += '\n' + line.trim();
        }
        // text outside a labelled question (headings, page numbers, intro) is ignored
    }
    push();
    return blocks.map(b => ({ ...b, question: b.question.replace(/\n{3,}/g, '\n\n').trim() }));
}

function tableRecords(tables) {
    const out = [];
    for (const rows of tables) {
        if (!rows.length) continue;
        const header = rows[0].map(h => h.trim().toLowerCase());
        if (!REQUIRED_COLUMNS.every(c => header.includes(c))) continue;
        const col = {}; REQUIRED_COLUMNS.forEach(c => { col[c] = header.indexOf(c); });
        rows.slice(1).forEach((r, i) => {
            if (!r.some(c => c.trim() !== '')) return;
            out.push({ where: `Table row ${i + 1}: `, title: r[col.title], topic: r[col.topic], difficulty: r[col.difficulty], question: r[col.question] });
        });
    }
    return out;
}

export function parseLabelledDocument(text, tables = []) {
    const records = tableRecords(tables);
    // tables that are not question tables may still hold labelled text in their cells
    const looseTables = tables.filter(t => !(t[0] && REQUIRED_COLUMNS.every(c => t[0].map(h => h.trim().toLowerCase()).includes(c))));
    const fullText = text + '\n\n' + looseTables.map(t => t.map(r => r.join('\n')).join('\n')).join('\n\n');
    parseLabelledBlocks(fullText).forEach((b, i) => {
        records.push({ where: `Question ${i + 1}${b.title ? ` ("${b.title.slice(0, 40)}")` : ''}: `, ...b });
    });
    if (!records.length) {
        // No labels anywhere: treat the file as plain questions, split them and estimate topic + difficulty.
        const auto = autoParseDocument(fullText, SHEET_LIMITS).questions;
        if (!auto.length) {
            return { ok: false, errors: ['No questions were found in this file. Upload a list of questions (numbered, bulleted, or one per paragraph). ' + LABELLED_FORMAT_HELP] };
        }
        if (auto.length > SHEET_LIMITS.maxQuestions) {
            return { ok: false, errors: [`Too many questions (${auto.length}). The maximum is ${SHEET_LIMITS.maxQuestions}.`] };
        }
        return { ok: true, questions: auto, auto: true };
    }
    return validateRecords(records);
}

// Reads any supported file and returns { ok, questions, kind } or { ok: false, errors }.
export async function parseSheetFile(file) {
    let data;
    try { data = await readSheetFile(file); }
    catch (e) {
        if (e instanceof ImportError) return { ok: false, errors: [e.message] };
        return { ok: false, errors: ['Could not read the file. Please try again.'] };
    }
    const result = data.kind === 'csv' ? parseSheet(data.text) : parseLabelledDocument(data.text, data.tables);
    return { ...result, kind: data.kind };
}

// ---------- In-memory store (session only) ----------
export const TOPIC_OPTIONS = Object.keys(TOPIC_LABELS).map(k => [k, TOPIC_LABELS[k]]);

export const customSheet = {
    fileName: '',
    auto: false,        // true when topic/difficulty were estimated from unlabelled questions
    questions: [],
    get loaded() { return this.questions.length > 0; },
    set(fileName, questions, auto = false) { this.fileName = fileName; this.questions = questions; this.auto = auto; },
    clear() { this.fileName = ''; this.questions = []; this.auto = false; },
    // review-list edits (a manual change is no longer a guess)
    update(index, changes) {
        const q = this.questions[index];
        if (!q) return;
        if (changes.topic && TOPIC_LABELS[changes.topic]) { q.topic = changes.topic; q.low = false; }
        if (changes.difficulty && DIFFICULTIES.includes(changes.difficulty)) q.difficulty = changes.difficulty;
    },
    difficultySummary() {
        const c = { easy: 0, medium: 0, hard: 0 };
        this.questions.forEach(q => { c[q.difficulty]++; });
        return `EASY ${c.easy} · MEDIUM ${c.medium} · HARD ${c.hard}`;
    },
    lowCount() { return this.questions.filter(q => q.low).length; },
    matching(topic, difficulty) {
        return this.questions
            .map((q, id) => ({ q, id }))
            .filter(({ q }) => q.topic === topic && q.difficulty === difficulty);
    },
    summary() {
        const counts = {};
        this.questions.forEach(q => { counts[q.topic] = (counts[q.topic] || 0) + 1; });
        return Object.keys(counts).map(t => `${TOPIC_LABELS[t]}: ${counts[t]}`).join(' · ');
    }
};

// Starter code for each supported language (the language selector itself is unchanged).
function buildTemplates(title) {
    const t = title.replace(/[\r\n]+/g, ' ');
    return {
        javascript: `// ${t}\n// Write your solution below.\n\n`,
        python: `# ${t}\n# Write your solution below.\n\n`,
        c: `#include <stdio.h>\n\n// ${t}\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
        cpp: `#include <iostream>\nusing namespace std;\n\n// ${t}\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
        java: `public class Solution {\n    // ${t}\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n`
    };
}

// Turn a sheet row into the same challenge shape the terminal already understands.
function buildChallenge(q) {
    const templates = buildTemplates(q.title);
    const body = escapeHtml(q.question).replace(/\r\n|\r|\n/g, '<br>');
    return {
        title: q.title,
        difficulty: q.difficulty,
        custom: true,
        selfVerify: true,   // no auto-grader for sheet questions: the player confirms their own solve
        description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">${TOPIC_LABELS[q.topic]} — ${escapeHtml(q.title)}</div>
                <div style="color:#7f95ad;font-size:0.75rem;letter-spacing:1px;margin-bottom:8px;">MY PROBLEM SHEET · ${q.difficulty.toUpperCase()}</div>
                <p style="color:#ccc;">${body}</p>
            `,
        templates,
        initialCode: templates.javascript,
        getProxy: () => ({}),
        validate: () => false,
        successMessage: 'PROBLEM SHEET QUESTION SOLVED — NOTE DECODED',
        failMessage: ''
    };
}

// Random question matching BOTH topic and difficulty; prefers ones not already used this match.
// Returns { id, topic, difficulty, challenge } or null when nothing matches.
export function pickSheetQuestion(topic, difficulty, excludeIds = []) {
    const pool = customSheet.matching(topic, difficulty);
    if (!pool.length) return null;
    const fresh = pool.filter(p => !excludeIds.includes(p.id));
    const choices = fresh.length ? fresh : pool;
    const pick = choices[Math.floor(Math.random() * choices.length)];
    return { id: pick.id, topic, difficulty, challenge: buildChallenge(pick.q) };
}
