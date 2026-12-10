// AutoClassify.js — turns a document of plain, unlabelled questions into sheet questions.
//   1. splitQuestions(): finds where each question starts/ends (numbering, bullets, paragraphs, or sentences),
//      and understands section headings such as "EASY", "Medium Questions" or "Graphs".
//   2. classifyQuestion(): estimates TOPIC and DIFFICULTY from the wording (keyword scoring).
// It runs 100% in the browser — no AI service, no server, nothing is sent anywhere. Because it is a
// heuristic, results are estimates; the game shows them in a review list where they can be changed.

const TOPICS = ['arrays', 'strings', 'searching', 'sorting', 'stack_queue', 'recursion', 'graphs'];

// weight 3 = strong signal, 2 = good signal, 1 = weak hint
const TOPIC_KEYWORDS = {
    arrays: [
        [/\barrays?\b/, 3], [/\bsub-?arrays?\b/, 3], [/\bmatri(?:x|ces)\b/, 2], [/\b(?:nums|integers?)\b/, 1],
        [/\btwo[- ]pointers?\b/, 2], [/\bprefix sum\b/, 2], [/\bsliding window\b/, 1], [/\brotate\b/, 1],
        [/\bduplicates?\b/, 1], [/\bkadane\b/, 3], [/\bcontiguous\b/, 1], [/\bin-?place\b/, 1], [/\blist of (?:numbers|integers|values)\b/, 2]
    ],
    strings: [
        [/\bstrings?\b/, 3], [/\bsub-?strings?\b/, 3], [/\bpalindrom\w*/, 3], [/\banagrams?\b/, 3], [/\bcharacters?\b/, 2],
        [/\bwords?\b/, 1], [/\bvowels?\b/, 2], [/\balphabet\w*/, 1], [/\bletters?\b/, 1], [/\btext\b/, 1],
        [/\bcase[- ]insensitive\b/, 1], [/\bconcatenat\w*/, 2]
    ],
    searching: [
        [/\bbinary search\b/, 4], [/\blinear search\b/, 4], [/\bsearch(?:ing)?\b/, 2], [/\blower bound|upper bound\b/, 3],
        [/\bfirst occurrence|last occurrence\b/, 2], [/\brotated (?:sorted )?array\b/, 3], [/\bpeak element\b/, 3],
        [/\btarget\b/, 1], [/\blook ?up\b/, 1], [/\bfind the index\b/, 1], [/\bsquare root\b/, 1], [/\bmissing (?:number|record|element)\b/, 1]
    ],
    sorting: [
        [/\bsort(?:ed|ing)?\b/, 2], [/\b(?:merge|quick|bubble|insertion|selection|heap|counting|radix) ?sort\b/, 4],
        [/\bascending|descending\b/, 1], [/\bmedian\b/, 2], [/\binversions?\b/, 3], [/\bmerge intervals?\b/, 3],
        [/\bk-?th (?:largest|smallest)\b/, 3], [/\bpriority\b/, 1], [/\brank(?:ing)?\b/, 1], [/\bintervals?\b/, 1], [/\bplatforms?\b/, 1]
    ],
    stack_queue: [
        [/\bstacks?\b/, 4], [/\bqueues?\b/, 4], [/\bdeque\b/, 3], [/\bpush(?:es|ed)?\b/, 1], [/\bpop(?:s|ped)?\b/, 1],
        [/\bparenthes\w*/, 2], [/\bbrackets?\b/, 2], [/\bpostfix|prefix expression|infix\b/, 3], [/\blifo|fifo\b/, 3],
        [/\bmonotonic\b/, 3], [/\bnext greater\b/, 3], [/\bhistogram\b/, 2], [/\bundo\b/, 1], [/\bdaily temperatures\b/, 3]
    ],
    recursion: [
        [/\brecurs\w*/, 4], [/\bbacktrack\w*/, 4], [/\bpermutations?\b/, 3], [/\bsubsets?\b/, 2], [/\bcombinations?\b/, 2],
        [/\bfibonacci\b/, 3], [/\bfactorial\b/, 3], [/\bhanoi\b/, 4], [/\bn-?queens?\b/, 4], [/\bpower set\b/, 3],
        [/\bdivide and conquer\b/, 2], [/\bmemoi[sz]\w*/, 2], [/\bdynamic programming\b/, 1], [/\bdigit sum\b/, 2], [/\bways to climb|climbing stairs\b/, 2]
    ],
    graphs: [
        [/\bgraphs?\b/, 4], [/\bnodes?\b/, 2], [/\bedges?\b/, 2], [/\bvert(?:ex|ices)\b/, 3], [/\bbfs\b|\bdfs\b/, 4],
        [/\bbreadth[- ]first|depth[- ]first\b/, 4], [/\bshortest path\b/, 3], [/\bdijkstra\b|\bbellman\b|\bfloyd\b/, 4],
        [/\badjacen\w*/, 3], [/\bconnected components?\b/, 4], [/\bcycles?\b/, 2], [/\btopological\b/, 4], [/\btrees?\b/, 2],
        [/\bunion[- ]find\b/, 3], [/\bislands?\b/, 2], [/\bnetwork\b/, 1], [/\bhops?\b/, 1], [/\bdirected\b/, 2]
    ]
};

// Difficulty features. Positive = harder.
const HARD_HINTS = [
    [/\bo\((?:n log n|log n|1)\)/i, 2], [/\bo\(n ?\* ?log ?n\)/i, 2], [/\bwithout (?:using )?(?:extra|additional) (?:space|memory)\b/, 2],
    [/\bconstant (?:extra )?space\b/, 2], [/\boptimal\b/, 1], [/\bminimum number of\b/, 1], [/\blongest\b/, 1], [/\blargest rectangle\b/, 3],
    [/\btrapp(?:ed|ing)\b/, 3], [/\bn-?queens?\b/, 3], [/\bdijkstra|cheapest|weighted\b/, 2], [/\btopological\b/, 3],
    [/\bdynamic programming\b/, 2], [/\bbacktrack\w*/, 2], [/\ball (?:possible|valid|distinct)\b/, 1], [/\bsubset sum\b/, 2],
    [/\bmerge intervals?\b/, 2], [/\bminimum platforms?\b/, 2], [/\brotated\b/, 2], [/\bpeak\b/, 1], [/\bcycle\b/, 1],
    [/\bmedian of two\b/, 4], [/\blru\b|\bword ladder\b|\bsliding window maximum\b/, 3], [/\bmax(?:imum)? (?:sub-?array|product)\b/, 2],
    [/\b10\^[5-9]\b|\b10\s?\*\*\s?[5-9]\b|\b1e[5-9]\b/, 2], [/\bmultiple (?:conditions|cases)\b/, 1]
];
const MEDIUM_HINTS = [
    [/\bbinary search\b/, 1], [/\btwo[- ]pointers?\b/, 1], [/\bsliding window\b/, 1], [/\bpalindrom\w*/, 0.5], [/\bfirst (?:unique|non-?repeating)\b/, 1],
    [/\bsecond (?:largest|smallest|highest)\b/, 1], [/\bpairs?\b/, 1], [/\binversions?\b/, 1], [/\bmedian\b/, 1], [/\bpostfix\b/, 1],
    [/\bbfs\b|\bdfs\b|\bshortest path\b|\bconnected components?\b/, 1], [/\bcount (?:all|the number of) (?:ways|pairs|paths|subsets)\b/, 1],
    [/\bnext greater\b|\bdaily temperatures\b/, 1], [/\bfibonacci\b|\bclimbing stairs\b/, 0.5], [/\bdesign\b|\bimplement\b/, 0.5], [/\bnested\b/, 0.5]
];
const EASY_HINTS = [
    [/\bprint\b/, 1], [/\breverse\b/, 1], [/\bsum of\b/, 0.5], [/\bcount the (?:number of )?(?:vowels|even|odd|elements|occurrences)\b/, 1],
    [/\bcheck (?:if|whether)\b/, 0.5], [/\b(?:find|return) the (?:maximum|minimum|largest|smallest|length)\b/, 1], [/\bis (?:a )?palindrome\b/, 0.5],
    [/\blinear search\b/, 1], [/\bsimple\b|\bbasic\b|\bsimply\b/, 1], [/\bfactorial\b/, 1], [/\bswap\b/, 1], [/\bfirst (?:and|or) last\b/, 1],
    [/\bcount of\b/, 0.5], [/\bnumber of (?:elements|characters|words)\b/, 0.5], [/\bremove duplicates\b/, 0.5], [/\bmissing (?:number|record)\b/, 0.5]
];

function normalizeKey(s) { return String(s).toLowerCase().replace(/[^a-z]/g, ''); }

const TOPIC_HEADING_ALIASES = {
    arrays: 'arrays', array: 'arrays', strings: 'strings', string: 'strings',
    searching: 'searching', search: 'searching', sorting: 'sorting', sort: 'sorting',
    stackqueue: 'stack_queue', stackandqueue: 'stack_queue', stacksqueues: 'stack_queue', stacksandqueues: 'stack_queue',
    stack: 'stack_queue', stacks: 'stack_queue', queue: 'stack_queue', queues: 'stack_queue',
    recursion: 'recursion', recursive: 'recursion', graphs: 'graphs', graph: 'graphs',
    sortingandsearching: null, searchingandsorting: null
};

export function classifyQuestion(text) {
    const t = ' ' + String(text).toLowerCase().replace(/\s+/g, ' ') + ' ';

    // ---- topic ----
    const scores = {};
    TOPICS.forEach(topic => {
        let s = 0;
        TOPIC_KEYWORDS[topic].forEach(([re, w]) => { if (re.test(t)) s += w; });
        scores[topic] = s;
    });
    // specific topics beat the generic ones (arrays/strings appear in almost every question)
    const priority = ['stack_queue', 'graphs', 'recursion', 'searching', 'sorting', 'strings', 'arrays'];
    let topic = 'arrays', best = 0;
    priority.forEach(tp => { if (scores[tp] > best) { best = scores[tp]; topic = tp; } });
    const topicConfident = best >= 3;

    // ---- difficulty ----
    let d = 0;
    const len = text.length;
    if (len < 110) d -= 1; else if (len > 700) d += 2; else if (len > 380) d += 1;
    HARD_HINTS.forEach(([re, w]) => { if (re.test(t)) d += w; });
    MEDIUM_HINTS.forEach(([re, w]) => { if (re.test(t)) d += w * 0.8; });
    EASY_HINTS.forEach(([re, w]) => { if (re.test(t)) d -= w; });
    const difficulty = d >= 1 ? 'hard' : d >= -0.5 ? 'medium' : 'easy';

    return { topic, difficulty, topicConfident, topicScore: best, difficultyScore: d };
}

// ---------- splitting ----------
const NOISE_RE = /^(?:page\s*)?\d{1,4}(?:\s*(?:of|\/)\s*\d{1,4})?$|^[-–—_=*·•\s]{3,}$/i;
const QLABEL_RE = /^\s*(?:question|problem|q)\s*\.?\s*\d{1,3}\s*[:.)\-]?\s*$/i;   // a bare "Question 3" caption
const NUM_RE = /^\s*(?:q(?:uestion)?\.?\s*)?(\d{1,3})\s*[.):\-]\s+(\S.*)$/i;
const BULLET_RE = /^\s*[-*\u2022\u25AA\u25CF\u25E6]\s+(\S.*)$/;
const CONT_RE = /^\s*(?:example|input|output|constraints?|note|explanation|sample|hint)s?\b\s*\d*\s*[:.\-]?/i;
const DIFF_LINE_RE = /^\s*(?:difficulty|level)?\s*[:\-–]?\s*\(?\[?\s*(easy|medium|hard)\s*\]?\)?\s*$/i;
const DIFF_HEADING_RE = /^\s*(?:(?:level|section|part)\s*\w*\s*[:\-–]?\s*)?(easy|medium|hard)\s*(?:level|questions?|problems?|section|tier|practice)?\s*[:\-–]?\s*$/i;
const INLINE_TAG_RE = /[\[(]\s*(easy|medium|hard)\s*[\])]|\b(?:difficulty|level)\s*[:\-–]\s*(easy|medium|hard)\b/i;

function topicFromHeading(line) {
    const words = line.trim().split(/\s+/);
    if (words.length === 0 || words.length > 5 || /[.?!]$/.test(line.trim())) return null;
    const stripped = line.replace(/\b(?:questions?|problems?|practice|section|topic|on|about|set|part|exercises?|based|the|of)\b/gi, ' ').replace(/[:\-–]/g, ' ');
    const key = normalizeKey(stripped);
    return key && Object.prototype.hasOwnProperty.call(TOPIC_HEADING_ALIASES, key) ? TOPIC_HEADING_ALIASES[key] : null;
}

function makeTitle(question) {
    let s = question.replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:write|create|design|implement|develop)\s+(?:a|an|the)?\s*(?:program|function|method|code|algorithm)?\s*(?:to|that|which|for)?\s*/i, '');
    s = s.charAt(0).toUpperCase() + s.slice(1);
    const first = s.split(/(?<=[.?!])\s/)[0];
    const words = first.split(' ');
    let t = words.slice(0, 8).join(' ');
    if (words.length > 8) t += '…';
    return t.replace(/[.:;,]$/, '').slice(0, 70) || 'Untitled question';
}

// A question's first line is a *title* ("Two Sum") when it is short, has no sentence punctuation and
// does not begin like an instruction or question ("Given…", "Write…", "How…").
const STARTER_RE = /^(?:given|write|find|implement|check|design|return|count|compute|determine|print|reverse|sort|calculate|create|build|develop|what|how|why|is|are|can|you|a|an|the|if|for|let|consider|suppose|use|evaluate|detect|rotate|search|remove|add|delete|insert|convert|explain|describe|list|identify|solve|show|prove|generate|traverse|simulate|there|in|your|we|each|every|assume)\b/i;
function looksLikeTitle(line) {
    const l = line.trim();
    return l.split(/\s+/).length <= 7 && !/[.?!:,;]/.test(l) && !STARTER_RE.test(l);
}

function endsSentence(line) { return /[.?!:)\]"]$/.test(line.trim()); }

// Returns [{ title, question, difficultyTag, topicHint, difficultyHint }]
export function splitQuestions(text) {
    let lines = String(text).split(/\r\n|\r|\n/).map(l => l.replace(/\u00A0/g, ' ').trim());

    // drop page numbers / rules, and short lines repeated 3+ times (running headers & footers)
    const freq = {};
    lines.forEach(l => { if (l && l.length < 80) freq[l] = (freq[l] || 0) + 1; });
    lines = lines.filter(l => l === '' || (!NOISE_RE.test(l) && !(freq[l] >= 3 && !NUM_RE.test(l) && !DIFF_HEADING_RE.test(l))));

    // ---- decide how questions are laid out ----
    const numbered = lines.filter(l => NUM_RE.test(l)).length;
    const bulleted = lines.filter(l => BULLET_RE.test(l)).length;
    const mode = numbered >= 2 ? 'num' : bulleted >= 2 ? 'bullet' : 'plain';

    const items = [];
    let cur = null;
    let ctxDifficulty = null, ctxTopic = null;

    const open = (firstLine, extra = {}) => {
        cur = { lines: firstLine ? [firstLine] : [], difficultyTag: null, topicHint: ctxTopic, difficultyHint: ctxDifficulty, ...extra };
        items.push(cur);
    };
    const close = () => { cur = null; };

    for (const line of lines) {
        if (line === '') {
            if (cur && mode === 'plain') { if (cur.lines.length) cur.paragraphEnd = true; }
            if (cur && mode !== 'plain') cur.lines.push('');
            continue;
        }
        const justOpened = cur && cur.lines.filter(Boolean).length <= 1;

        // difficulty tag line directly under a question's first line ("Medium") belongs to that question
        const dl = DIFF_LINE_RE.exec(line);
        if (dl && cur && justOpened && mode !== 'plain' && looksLikeTitle(cur.lines.find(Boolean) || '')) { cur.difficultyTag = dl[1].toLowerCase(); continue; }

        if (QLABEL_RE.test(line)) { close(); continue; }   // bare "Question 3" caption: next text starts a new question

        // section headings set the context for the questions that follow
        const dh = DIFF_HEADING_RE.exec(line);
        if (dh) { ctxDifficulty = dh[1].toLowerCase(); close(); continue; }
        const th = topicFromHeading(line);
        if (th !== undefined && th !== null && !(mode === 'num' && NUM_RE.test(line))) { ctxTopic = th; close(); continue; }

        if (mode === 'num') {
            const m = NUM_RE.exec(line);
            if (m) { open(m[2]); continue; }
            if (cur) cur.lines.push(line);
            // text before the first number (intro) is ignored
        } else if (mode === 'bullet') {
            const m = BULLET_RE.exec(line);
            if (m) { open(m[1]); continue; }
            if (cur) cur.lines.push(line);
        } else {
            // plain: example/input/output lines continue the previous question; a blank line, or a finished
            // sentence followed by a new capitalised line, starts the next question
            if (cur && CONT_RE.test(line)) cur.lines.push(line);
            else if (!cur || cur.paragraphEnd) open(line);
            else {
                const last = cur.lines[cur.lines.length - 1];
                if (endsSentence(last) && /^[A-Z0-9]/.test(line)) open(line); else cur.lines.push(line);
            }
        }
    }

    // ---- build questions ----
    const out = [];
    for (const it of items) {
        const raw = it.lines;
        while (raw.length && raw[raw.length - 1] === '') raw.pop();
        if (!raw.length) continue;

        // short first line without a full stop followed by more text = a title ("Two Sum")
        let title = '', body = raw.slice();
        const first = raw[0];
        const hasMore = raw.slice(1).some(l => l.trim() !== '');
        if (hasMore && looksLikeTitle(first) && (mode === 'num' || mode === 'bullet')) {
            title = first; body = raw.slice(1);
        }
        // join wrapped lines with spaces; keep example/input/output lines and paragraph breaks on new lines
        let q = '';
        body.forEach((l, i) => {
            if (l === '') { q += '\n'; return; }
            if (!q) q = l;
            else if (q.endsWith('\n')) q += l;
            else if (CONT_RE.test(l)) q += '\n' + l;
            else q += ' ' + l;
        });
        q = q.replace(/\n{3,}/g, '\n\n').trim();

        // inline "(Hard)" / "Difficulty: Medium" tag
        let tag = it.difficultyTag;
        const mt = INLINE_TAG_RE.exec(q.slice(0, 200) + ' ' + title);
        if (mt) {
            tag = tag || (mt[1] || mt[2]).toLowerCase();
            q = q.replace(INLINE_TAG_RE, '').replace(/\s{2,}/g, ' ').trim();
            title = title.replace(INLINE_TAG_RE, '').trim();
        }

        if (q.length < 20 || q.split(/\s+/).length < 4) continue;   // headings, captions, stray lines
        out.push({
            title: title || makeTitle(q), question: q,
            difficultyTag: tag, difficultyHint: it.difficultyHint, topicHint: it.topicHint
        });
    }
    return out;
}

// Full pipeline for an unlabelled document. Returns { questions, counts } — questions carry
// auto:true and low:true when the topic was a weak guess.
export function autoParseDocument(text, limits) {
    const parts = splitQuestions(text);
    const questions = parts.map(p => {
        const c = classifyQuestion(p.title + ' ' + p.question);
        const topic = p.topicHint || c.topic;
        const difficulty = p.difficultyTag || p.difficultyHint || c.difficulty;
        const topicKnown = !!p.topicHint || c.topicConfident;
        return {
            title: p.title.slice(0, limits.maxTitle), topic, difficulty,
            question: p.question.slice(0, limits.maxQuestion),
            auto: true, low: !topicKnown,
            difficultySource: p.difficultyTag ? 'tag' : p.difficultyHint ? 'heading' : 'estimated',
            topicSource: p.topicHint ? 'heading' : 'estimated'
        };
    });
    return { questions };
}
