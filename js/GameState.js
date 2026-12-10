class GameState {
    constructor() {
        this.flags = {};
        this.objectives = [];
        this.currentObjectiveIndex = 0;

        // --- DSA Skill Path & Ability Progression ---
        this.questionSource = 'default'; // 'default' | 'sheet' (My Problem Sheet)
        this.selectedDifficulty = null; // 'easy' | 'medium' | 'hard'
        this.selectedTopic = null;      // 'arrays' | 'strings' | 'searching' | 'sorting' | 'stack_queue' | 'recursion' | 'graphs'
        this.abilities = {};            // { [abilityId]: { unlocked, cooldownUntil, ... } }
        this.playerHealth = 100;
        this.playerMaxHealth = 100;
        this.challengeCycle = 0;
        this.level = 1;                 // current progression level (kept across restarts of the same level)
    }

    configureObjectives(objectives) {
        this.objectives = objectives;
        this.currentObjectiveIndex = 0;
        this.updateObjectiveUI();
    }

    setObjective(index) {
        if (index >= 0 && index < this.objectives.length) {
            this.currentObjectiveIndex = index;
            this.updateObjectiveUI();
        }
    }

    completeObjective(index) {
        if (index === this.currentObjectiveIndex) {
            this.currentObjectiveIndex = Math.min(this.objectives.length - 1, index + 1);
            this.updateObjectiveUI();
        }
    }

    updateObjectiveUI() {
        const titleEl = document.getElementById('objective-title-text');
        const hintEl = document.getElementById('objective-hint-text');
        const obj = this.objectives[this.currentObjectiveIndex];
        if (titleEl) {
            titleEl.textContent = obj ? obj.title : '';
        }
        if (hintEl) {
            hintEl.textContent = obj ? obj.hint : '';
        }
    }

    setFlag(key, value) {
        this.flags[key] = value;
    }

    getFlag(key) {
        return this.flags[key];
    }

    // --- Ability helpers ---
    unlockAbility(abilityId, config = {}) {
        this.abilities[abilityId] = { unlocked: true, cooldownUntil: 0, ...config };
        document.dispatchEvent(new CustomEvent('abilityUnlocked', { detail: { abilityId, name: config.name } }));
    }

    hasAbility(abilityId) {
        return !!(this.abilities[abilityId] && this.abilities[abilityId].unlocked);
    }

    // --- Player health helpers ---
    damagePlayer(amount, source = null) {
        this.playerHealth = Math.max(0, this.playerHealth - amount);
        document.dispatchEvent(new CustomEvent('playerHealthChanged', {
            detail: { health: this.playerHealth, maxHealth: this.playerMaxHealth, amount, source }
        }));
        return this.playerHealth;
    }

    // Full match reset (health, powers, flags, progress). selectedTopic is kept.
    reset() {
        this.flags = {};
        this.abilities = {};
        this.challengeCycle = 0;
        this.currentObjectiveIndex = 0;
        this.playerHealth = this.playerMaxHealth;
        document.dispatchEvent(new CustomEvent('playerHealthChanged', {
            detail: { health: this.playerHealth, maxHealth: this.playerMaxHealth, amount: 0, source: null, reset: true }
        }));
    }

    healPlayer(amount) {
        this.playerHealth = Math.min(this.playerMaxHealth, this.playerHealth + amount);
        document.dispatchEvent(new CustomEvent('playerHealthChanged', {
            detail: { health: this.playerHealth, maxHealth: this.playerMaxHealth }
        }));
    }
}

export const gameState = new GameState();
