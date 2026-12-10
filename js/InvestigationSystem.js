import { gameState } from './GameState.js';

class InvestigationSystem {
    constructor() {
        this.overlay = document.getElementById('ledger-overlay');
        this.list = document.getElementById('clue-list');
        this.closeBtn = document.getElementById('close-ledger');
        
        this.closeBtn.onclick = () => this.hide();
        document.addEventListener('toggleLedger', () => this.toggle());
    }

    toggle() {
        if (this.overlay.classList.contains('hidden')) {
            this.show();
        } else {
            this.hide();
        }
    }

    show() {
        this.updateList();
        this.overlay.classList.remove('hidden');
        document.exitPointerLock();
    }

    hide() {
        this.overlay.classList.add('hidden');
    }

    updateList() {
        this.list.innerHTML = '';
        if (gameState.clues.length === 0) {
            this.list.innerHTML = '<li>No evidence collected yet.</li>';
            return;
        }

        gameState.clues.forEach(clue => {
            const li = document.createElement('li');
            li.className = 'clue-item';
            li.innerHTML = `
                <span class="clue-title">${clue.title}</span>
                <p>${clue.content}</p>
                <small style="color:#666">${clue.timestamp}</small>
            `;
            this.list.appendChild(li);
        });
    }
}

export default InvestigationSystem;
