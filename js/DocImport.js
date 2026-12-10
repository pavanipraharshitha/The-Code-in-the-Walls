// DocImport.js — reads a PDF / Word (.docx) / PowerPoint (.pptx) / text file in the browser and
// returns plain text (+ any tables) for CustomSheet to turn into questions.
// Everything runs locally in this tab: the file is never uploaded anywhere.
// jszip + pdf.js are bundled into the game build and loaded lazily, only when such a file is chosen.

export const FILE_LIMITS = {
    csvBytes: 1024 * 1024,          // 1 MB
    otherBytes: 10 * 1024 * 1024,   // 10 MB for pdf / docx / pptx
    maxPdfPages: 200,
    maxXmlChars: 20 * 1024 * 1024
};

export const SUPPORTED_HELP = 'CSV, PDF, DOCX, PPTX or TXT';

export function fileExtension(name) {
    const m = /\.([a-z0-9]+)$/i.exec(name || '');
    return m ? m[1].toLowerCase() : '';
}

class ImportError extends Error {}
const fail = (msg) => { throw new ImportError(msg); };

async function loadZip(file, what) {
    let JSZip;
    try { JSZip = (await import('jszip')).default; }
    catch (e) { fail('Document import is not available in this build (the jszip library could not be loaded).'); }
    try { return await JSZip.loadAsync(await file.arrayBuffer()); }
    catch (e) { fail(`This is not a valid ${what} file (it could not be opened). If it is password-protected or damaged, re-save it and try again.`); }
}

async function readXml(zip, path, what) {
    const entry = zip.file(path);
    if (!entry) fail(`This is not a valid ${what} file (missing ${path}).`);
    const xml = await entry.async('string');
    if (xml.length > FILE_LIMITS.maxXmlChars) fail('The document is too large to read.');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) fail(`The ${what} file contains unreadable content.`);
    return doc;
}

// Text of one paragraph element (<w:p> or <a:p>): runs, tabs and line breaks.
function paragraphText(p) {
    let out = '';
    const walk = (n) => {
        for (const c of Array.from(n.childNodes)) {
            if (c.nodeType !== 1) continue;
            const name = c.localName;
            if (name === 't') out += c.textContent;
            else if (name === 'tab') out += ' ';
            else if (name === 'br' || name === 'cr') out += '\n';
            else walk(c);
        }
    };
    walk(p);
    return out;
}

// Paragraphs belonging to a table cell, joined with newlines. Word keeps them directly inside the
// cell (<w:tc><w:p>); PowerPoint wraps them (<a:tc><a:txBody><a:p>), so look through wrappers
// but not into nested tables.
function cellText(cell) {
    const paras = [];
    const walk = (n) => {
        for (const c of Array.from(n.childNodes)) {
            if (c.nodeType !== 1) continue;
            if (c.localName === 'p') paras.push(c);
            else if (c.localName !== 'tbl') walk(c);
        }
    };
    walk(cell);
    return paras.map(paragraphText).join('\n').trim();
}

function tableRows(tbl) {
    return Array.from(tbl.childNodes)
        .filter(n => n.nodeType === 1 && n.localName === 'tr')
        .map(tr => Array.from(tr.childNodes).filter(n => n.nodeType === 1 && n.localName === 'tc').map(cellText));
}

// ---------- DOCX ----------
async function readDocx(file) {
    const zip = await loadZip(file, '.docx');
    const doc = await readXml(zip, 'word/document.xml', '.docx');
    const body = doc.getElementsByTagName('w:body')[0] || doc.documentElement;
    const lines = [], tables = [];
    for (const node of Array.from(body.childNodes)) {
        if (node.nodeType !== 1) continue;
        if (node.localName === 'p') lines.push(...paragraphText(node).split('\n'));
        else if (node.localName === 'tbl') tables.push(tableRows(node));
    }
    return { text: lines.join('\n'), tables };
}

// ---------- PPTX ----------
async function readPptx(file) {
    const zip = await loadZip(file, '.pptx');
    const slidePaths = Object.keys(zip.files)
        .filter(p => /^ppt\/slides\/slide\d+\.xml$/.test(p))
        .sort((a, b) => parseInt(a.match(/(\d+)\.xml$/)[1], 10) - parseInt(b.match(/(\d+)\.xml$/)[1], 10));
    if (!slidePaths.length) fail('This is not a valid .pptx file (no slides found).');
    const lines = [], tables = [];
    for (const path of slidePaths) {
        const doc = await readXml(zip, path, '.pptx');
        const tbls = Array.from(doc.getElementsByTagName('a:tbl'));
        const tblSet = new Set(tbls);
        for (const p of Array.from(doc.getElementsByTagName('a:p'))) {
            // table cell text is returned through `tables`, not as loose lines
            let anc = p.parentNode, inTable = false;
            while (anc) { if (tblSet.has(anc)) { inTable = true; break; } anc = anc.parentNode; }
            if (!inTable) lines.push(...paragraphText(p).split('\n'));
        }
        tbls.forEach(t => tables.push(tableRows(t)));
        lines.push('');   // blank line between slides
    }
    return { text: lines.join('\n'), tables };
}

// ---------- PDF ----------
async function readPdf(file) {
    let pdfjs;
    try {
        pdfjs = await import('pdfjs-dist/legacy/build/pdf.js');
        const worker = await import('pdfjs-dist/legacy/build/pdf.worker.js');
        // Run pdf.js's worker code on the main thread (no Worker / no network fetch needed).
        globalThis.pdfjsWorker = { WorkerMessageHandler: (worker.default || worker).WorkerMessageHandler || worker.WorkerMessageHandler };
    } catch (e) { fail('PDF import is not available in this build (the pdf.js library could not be loaded).'); }
    const lib = pdfjs.default && pdfjs.default.getDocument ? pdfjs.default : pdfjs;

    let pdf;
    try {
        pdf = await lib.getDocument({
            data: new Uint8Array(await file.arrayBuffer()),
            isEvalSupported: false, useSystemFonts: false, disableFontFace: true
        }).promise;
    } catch (e) {
        if (e && e.name === 'PasswordException') fail('This PDF is password-protected. Remove the password and try again.');
        fail('This is not a valid PDF file (it could not be opened).');
    }
    if (pdf.numPages > FILE_LIMITS.maxPdfPages) fail(`The PDF has ${pdf.numPages} pages. The maximum is ${FILE_LIMITS.maxPdfPages}.`);

    const lines = [];
    for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n);
        const content = await page.getTextContent();
        // group text pieces into visual lines by their vertical position
        const rows = [];
        for (const it of content.items) {
            if (!it.str || !it.transform) continue;
            const y = it.transform[5], x = it.transform[4];
            let row = rows.find(r => Math.abs(r.y - y) < 2.5);
            if (!row) { row = { y, parts: [] }; rows.push(row); }
            row.parts.push({ x, s: it.str });
        }
        rows.sort((a, b) => b.y - a.y);
        let prevY = null;
        for (const r of rows) {
            r.parts.sort((a, b) => a.x - b.x);
            const text = r.parts.map(p => p.s).join(' ').replace(/\s+/g, ' ').trim();
            if (prevY !== null && prevY - r.y > 22) lines.push('');   // larger vertical gap = paragraph break
            if (text) lines.push(text);
            prevY = r.y;
        }
        lines.push('');
    }
    const text = lines.join('\n');
    if (!text.trim()) fail('No selectable text was found in this PDF. Scanned or image-only PDFs are not supported (there is no OCR).');
    return { text, tables: [] };
}

// Returns { kind, text, tables } — kind is 'csv' | 'pdf' | 'docx' | 'pptx' | 'txt'.
export async function readSheetFile(file) {
    const ext = fileExtension(file.name);
    if (ext === 'doc') fail(`"${file.name}" is an old Word (.doc) file. Please save it as .docx and upload that.`);
    if (ext === 'ppt') fail(`"${file.name}" is an old PowerPoint (.ppt) file. Please save it as .pptx and upload that.`);
    if (ext === 'xls' || ext === 'xlsx') fail(`Spreadsheets (.${ext}) are not supported. In Excel use File > Save As > CSV (UTF-8) and upload the .csv.`);
    if (!['csv', 'pdf', 'docx', 'pptx', 'txt', 'md'].includes(ext)) {
        fail(`"${file.name}" is not a supported file type. Please upload ${SUPPORTED_HELP}.`);
    }
    if (file.size === 0) fail('The file is empty.');
    const limit = ext === 'csv' || ext === 'txt' || ext === 'md' ? FILE_LIMITS.csvBytes : FILE_LIMITS.otherBytes;
    if (file.size > limit) fail(`The file is too large (${Math.ceil(file.size / 1024)} KB). The maximum for .${ext} is ${Math.round(limit / 1024)} KB.`);

    if (ext === 'csv' || ext === 'txt' || ext === 'md') {
        let text;
        try { text = await file.text(); } catch (e) { fail('Could not read the file. Please try again.'); }
        return { kind: ext === 'csv' ? 'csv' : 'txt', text, tables: [] };
    }
    if (ext === 'docx') return { kind: 'docx', ...(await readDocx(file)) };
    if (ext === 'pptx') return { kind: 'pptx', ...(await readPptx(file)) };
    return { kind: 'pdf', ...(await readPdf(file)) };
}

export { ImportError };
