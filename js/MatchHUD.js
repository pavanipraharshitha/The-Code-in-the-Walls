// MatchHUD.js — small DOM helper for the multiplayer-style match HUD.
// All lookups happen at call time so it is safe to import before the DOM is ready,
// and it silently does nothing if an element is missing (e.g. in headless tests).

const $ = (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);

class MatchHUD {
    feed(text, kind = 'info') {
        const box = $('match-feed');
        if (!box) return;
        const item = document.createElement('div');
        item.className = 'feed-item feed-' + kind;
        item.textContent = text;
        box.appendChild(item);
        while (box.children.length > 6) box.removeChild(box.firstChild);
        setTimeout(() => { if (item.parentNode) item.parentNode.removeChild(item); }, 8000);
    }

    toast(text, ms = 2400) {
        const el = $('match-toast');
        if (!el) return;
        el.textContent = text;
        el.classList.remove('hidden');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
    }

    flashDamage() {
        const el = $('damage-flash');
        if (!el) return;
        el.classList.add('on');
        clearTimeout(this._flashTimer);
        this._flashTimer = setTimeout(() => el.classList.remove('on'), 220);
    }

    hitMarker(kill = false) {
        const el = $('hit-marker');
        if (!el) return;
        el.classList.toggle('kill', !!kill);
        el.classList.add('on');
        clearTimeout(this._hitTimer);
        this._hitTimer = setTimeout(() => el.classList.remove('on'), 140);
    }

    // rows: [{ name, you, alive, stars, solved:[bool,bool], power, kills }]
    renderScoreboard(rows, aliveCount, total) {
        const el = $('scoreboard');
        if (!el) return;
        const head = `<div class="sb-head">PLAYERS ALIVE <span>${aliveCount}/${total}</span></div>`;
        const body = rows.map(r => {
            const stars = r.stars ? '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) : '';
            const notes = !r.solved ? '' : r.solved.map((s, i) => `<i class="${s ? 'on' : ''}">${i + 1}</i>`).join('');
            const pw = r.power ? `<b class="sb-power" title="${r.power}">⚡</b>` : '';
            return `<div class="sb-row ${r.alive ? '' : 'dead'} ${r.you ? 'you' : ''}">` +
                `<span class="sb-name">${r.name}</span>` +
                `<span class="sb-stars">${stars}</span>` +
                `<span class="sb-notes">${notes}</span>${pw}` +
                `<span class="sb-kills">☠${r.kills}</span></div>`;
        }).join('');
        el.innerHTML = head + body;
    }

    reset() {
        const feed = $('match-feed');
        if (feed) feed.innerHTML = '';
        const toast = $('match-toast');
        if (toast) toast.classList.add('hidden');
        const flash = $('damage-flash');
        if (flash) flash.classList.remove('on');
    }
}

export const matchHUD = new MatchHUD();
