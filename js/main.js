import Engine from './Engine.js';
import InteractionSystem from './InteractionSystem.js';
import TerminalSystem from './TerminalSystem.js';
import LevelManager from './levels/LevelManager.js';
import AbilitySystem from './AbilitySystem.js';
import EnemySystem from './EnemySystem.js';
import MultiplayerSync from './MultiplayerSync.js';
import { audioSystem } from './AudioSystem.js';
import { gameState } from './GameState.js';
import { parseSheetFile, customSheet, NO_MATCH_MESSAGE, TOPIC_OPTIONS } from './CustomSheet.js';
import { matchHUD } from './MatchHUD.js';
import { createViewModel } from './HumanModel.js';
import { POWERS, getLevelConfig, effectiveDifficulty } from './LevelProgression.js';
import { initOffline } from './offline.js';

const ABILITY_DISPLAY_NAMES = {
    speedBoost: 'SPEED BOOST',
    stealth: 'STEALTH CLOAK',
    enemyScanner: 'ENEMY SCANNER',
    damageBoost: 'PRIORITY OVERDRIVE',
    kineticShield: 'KINETIC SHIELD',
    decoySignal: 'DECOY CLONE',
    phaseShift: 'PHASE SHIFT'
};

class Game {
    constructor() {
        this.engine = new Engine('game-container');
        this.interaction = new InteractionSystem(this.engine.camera, this.engine.scene);
        this.terminal = new TerminalSystem();
        this.multiplayerSync = new MultiplayerSync();

        this.state = 'menu';   // 'menu' | 'playing' | 'dead' | 'won'
        this.started = false;

        this.enemySystem = new EnemySystem(this.engine.scene, this.engine.camera, this.interaction, () => this.abilitySystem, this.engine.arena);
        this.abilitySystem = new AbilitySystem(this.engine.camera, this.enemySystem);

        this.levelManager = new LevelManager(this.engine, this.interaction, this.terminal, this.abilitySystem, this.enemySystem, this.multiplayerSync);

        // First-person blaster: camera must be in the scene for its children to render
        this.engine.scene.add(this.engine.camera);
        this.viewModel = createViewModel();
        this.engine.camera.add(this.viewModel);
        this.enemySystem.viewModel = this.viewModel;
        this.resetPlayer();

        this.lastTime = performance.now();

        this.setupTopicSelect();
        this.setupMatchFlow();
        this.setupHudListeners();
        this.setupMuteButton();
    }

    setupTopicSelect() {
        const overlay = document.getElementById('topic-select-overlay');
        const buttons = overlay.querySelectorAll('.topic-btn');
        const diffPanel = document.getElementById('difficulty-panel');
        const topicGrid = overlay.querySelector('.topic-grid');
        const topicSub = overlay.querySelector('.topic-select-sub');
        const sourcePanel = document.getElementById('source-panel');
        let pendingTopic = null;

        this.setupQuestionSource();

        // Step 1 → 2: topic picked, ask for difficulty (topic system itself is unchanged).
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                // "My Problem Sheet" needs a valid CSV before the player can continue.
                if (gameState.questionSource === 'sheet' && !customSheet.loaded) {
                    this.showSheetStatus('error', ['Upload a valid CSV problem sheet first, or switch back to DEFAULT QUESTIONS.']);
                    return;
                }
                pendingTopic = btn.dataset.topic;
                document.getElementById('difficulty-topic-label').textContent =
                    pendingTopic.replace('_', ' / ').toUpperCase();
                topicGrid.classList.add('hidden');
                topicGrid.style.display = 'none';
                topicSub.style.display = 'none';
                sourcePanel.style.display = 'none';
                this.hideDifficultyMessage();
                diffPanel.classList.remove('hidden');
            });
        });

        document.getElementById('difficulty-back').addEventListener('click', () => {
            this.showTopicStep();
        });

        // Step 2 → start: original start-up code, now also saving the difficulty.
        diffPanel.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!pendingTopic) return;
                const topic = pendingTopic;

                // Problem sheet: don't start a match that could never hand out a question.
                if (gameState.questionSource === 'sheet' && !customSheet.matching(topic, btn.dataset.difficulty).length) {
                    const msg = document.getElementById('difficulty-message');
                    msg.textContent = NO_MATCH_MESSAGE;
                    msg.classList.remove('hidden');
                    return;
                }
                gameState.selectedTopic = topic;
                gameState.selectedDifficulty = btn.dataset.difficulty;
                overlay.classList.add('hidden');
                audioSystem.init();

                const badge = document.getElementById('dsa-path-badge');
                if (badge) {
                    badge.textContent = `DSA PATH: ${topic.replace('_', ' / ').toUpperCase()} — ${gameState.selectedDifficulty.toUpperCase()}${gameState.questionSource === 'sheet' ? ' · MY SHEET' : ''}`;
                }

                document.getElementById('ability-row').style.display = 'flex';
                document.getElementById('ability-name-label').textContent = 'NO POWER';
                gameState.level = 1;    // a fresh run from the menu always begins at level 1

                if (!this.started) this.startGame();
                else this.restartMatch();
            });
        });
    }

    // Show the topic grid again (and hide the difficulty step).
    showTopicStep() {
        const overlay = document.getElementById('topic-select-overlay');
        document.getElementById('difficulty-panel').classList.add('hidden');
        const grid = overlay.querySelector('.topic-grid');
        grid.classList.remove('hidden');
        grid.style.display = '';
        overlay.querySelector('.topic-select-sub').style.display = '';
        document.getElementById('source-panel').style.display = '';
        this.hideDifficultyMessage();
    }

    hideDifficultyMessage() {
        const msg = document.getElementById('difficulty-message');
        if (msg) { msg.classList.add('hidden'); msg.textContent = ''; }
    }

    // ---- Phase 2: question source (default bank vs. the player's own CSV sheet) ----
    setupQuestionSource() {
        const srcButtons = document.querySelectorAll('.source-btn');
        const uploadBox = document.getElementById('sheet-upload');
        const fileInput = document.getElementById('sheet-file');

        const render = () => {
            srcButtons.forEach(b => b.classList.toggle('active', b.dataset.source === gameState.questionSource));
            uploadBox.classList.toggle('hidden', gameState.questionSource !== 'sheet');
            if (gameState.questionSource === 'sheet' && customSheet.loaded) this.showSheetLoaded();
            else if (gameState.questionSource !== 'sheet') { this.showSheetStatus(null); document.getElementById('sheet-review').classList.add('hidden'); }
        };

        srcButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                gameState.questionSource = btn.dataset.source;
                render();
            });
        });

        fileInput.addEventListener('change', async () => {
            const file = fileInput.files && fileInput.files[0];
            fileInput.value = '';   // lets the same file be picked again after fixing it
            if (!file) return;
            customSheet.clear();    // the status shown always matches what is actually loaded
            document.getElementById('sheet-review').classList.add('hidden');

            this.showSheetStatus('ok', ['Reading file…']);
            const result = await parseSheetFile(file);   // runs locally in this tab; nothing is uploaded
            if (!result.ok) {
                const shown = result.errors.slice(0, 8);
                if (result.errors.length > shown.length) shown.push(`…and ${result.errors.length - shown.length} more problem(s).`);
                this.showSheetStatus('error', shown, `Could not load "${file.name}" — ${result.errors.length} problem(s) found:`);
                return;
            }
            this.sheetKind = result.kind;
            customSheet.set(file.name, result.questions, !!result.auto);
            this.showSheetLoaded();
        });

        render();
    }

    showSheetLoaded() {
        const kind = this.sheetKind ? ' (' + this.sheetKind.toUpperCase() + ')' : '';
        const n = customSheet.questions.length;
        const lines = [];
        if (customSheet.auto) {
            lines.push(`Sorted automatically: ${customSheet.difficultySummary()}`);
            lines.push(customSheet.summary());
            const low = customSheet.lowCount();
            if (low) lines.push(`⚠ ${low} question(s) have an uncertain topic.`);
            lines.push('Topic and difficulty are estimated from the wording (section headings and tags like "Hard" are used when present). Check them in the review list below — you can change any of them.');
        } else {
            lines.push(customSheet.summary());
        }
        this.showSheetStatus('ok', lines,
            `✔ "${customSheet.fileName}"${kind} loaded — ${n} question(s). ` + (customSheet.auto ? 'Questions were split and sorted for you.' : 'Now choose a topic.'));
        this.renderSheetReview();
    }

    // Review list (auto-sorted sheets only): every detected question with editable topic + difficulty.
    renderSheetReview() {
        const box = document.getElementById('sheet-review');
        const list = document.getElementById('sheet-review-list');
        list.textContent = '';
        if (!customSheet.auto || !customSheet.loaded) { box.classList.add('hidden'); return; }
        box.classList.remove('hidden');
        document.getElementById('sheet-review-summary').textContent = `REVIEW DETECTED QUESTIONS (${customSheet.questions.length}) — click to check / change topic & difficulty`;

        const makeSelect = (options, value, onChange, cls) => {
            const sel = document.createElement('select');
            sel.className = cls;
            options.forEach(([v, label]) => { const o = document.createElement('option'); o.value = v; o.textContent = label; if (v === value) o.selected = true; sel.appendChild(o); });
            sel.addEventListener('change', () => onChange(sel.value));
            return sel;
        };
        const diffOptions = [['easy', 'EASY'], ['medium', 'MEDIUM'], ['hard', 'HARD']];

        customSheet.questions.forEach((q, i) => {
            const row = document.createElement('div');
            row.className = 'review-row';
            const text = document.createElement('div');
            text.className = 'review-text';
            const head = document.createElement('strong');
            head.textContent = `${i + 1}. ${q.title}`;
            const body = document.createElement('span');
            body.textContent = q.question.length > 160 ? q.question.slice(0, 160) + '…' : q.question;
            text.appendChild(head); text.appendChild(document.createElement('br')); text.appendChild(body);
            const warn = document.createElement('span');
            warn.className = 'review-warn';
            warn.textContent = q.low ? '⚠' : '';
            warn.title = 'Uncertain topic — please check';
            const topicSel = makeSelect(TOPIC_OPTIONS, q.topic, (v) => { customSheet.update(i, { topic: v }); warn.textContent = ''; this.refreshSheetCounts(); }, 'rv-topic');
            const diffSel = makeSelect(diffOptions, q.difficulty, (v) => { customSheet.update(i, { difficulty: v }); this.refreshSheetCounts(); }, 'rv-diff');
            row.appendChild(text); row.appendChild(warn); row.appendChild(topicSel); row.appendChild(diffSel);
            list.appendChild(row);
        });
    }

    // After an edit in the review list, refresh the counts line in the status box.
    refreshSheetCounts() {
        const box = document.getElementById('sheet-status');
        const items = box.querySelectorAll('li');
        if (items.length >= 2) {
            items[0].textContent = `Sorted automatically: ${customSheet.difficultySummary()}`;
            items[1].textContent = customSheet.summary();
            const low = customSheet.lowCount();
            if (items[2] && items[2].textContent.startsWith('⚠')) items[2].textContent = low ? `⚠ ${low} question(s) have an uncertain topic.` : '✔ All topics confirmed.';
        }
    }

    // kind: 'ok' | 'error' | null (hide). Text is set via textContent, never as HTML.
    showSheetStatus(kind, lines = [], heading = '') {
        const box = document.getElementById('sheet-status');
        box.textContent = '';
        if (!kind) { box.className = 'hidden'; return; }
        box.className = kind;
        if (heading) {
            const h = document.createElement('div');
            h.textContent = heading;
            h.style.fontWeight = 'bold';
            box.appendChild(h);
        }
        if (lines.length === 1 && !heading) { box.appendChild(document.createTextNode(lines[0])); return; }
        const ul = document.createElement('ul');
        lines.forEach(l => { const li = document.createElement('li'); li.textContent = l; ul.appendChild(li); });
        box.appendChild(ul);
    }

    setupMuteButton() {
        const muteBtn = document.getElementById('mute-btn');
        if (muteBtn) {
            muteBtn.addEventListener('click', () => {
                const isMuted = audioSystem.toggleMute();
                muteBtn.textContent = isMuted ? '🔇 SOUND: OFF' : '🔊 SOUND: ON';
            });
        }
    }

    setupHudListeners() {
        const healthFill = document.getElementById('health-bar-fill');
        document.addEventListener('playerHealthChanged', (e) => {
            const pct = Math.max(0, Math.min(100, (e.detail.health / e.detail.maxHealth) * 100));
            healthFill.style.width = pct + '%';

            if (e.detail.health <= 0) {
                this.handlePlayerDefeated();
            }
        });

        const banner = document.getElementById('ability-unlocked-banner');
        document.addEventListener('abilityUnlocked', (e) => {
            const name = (e.detail.name || ABILITY_DISPLAY_NAMES[e.detail.abilityId] || 'NEW POWER').toUpperCase();
            banner.textContent = `POWER UNLOCKED: ${name} — Press F to activate!`;
            banner.classList.remove('hidden');
            audioSystem.playSuccessSound();
            setTimeout(() => banner.classList.add('hidden'), 3500);
        });
    }

    handlePlayerDefeated() {
        if (this.state !== 'playing') return;
        this.state = 'dead';
        this.enemySystem.matchActive = false;
        this.enemySystem.freeze(true);
        this.terminal.hide();
        this.releaseMouse();
        const by = this.enemySystem.player.killedBy;
        document.getElementById('death-subtitle').textContent = by ? `Eliminated by ${by}` : 'You were eliminated';
        document.getElementById('death-overlay').classList.remove('hidden');
        audioSystem.playBeep(110, 'sawtooth', 0.6, 0.18);
    }

    releaseMouse() {
        this.engine.isLocked = false;
        this.engine.container.classList.remove('mouse-captured');
        if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    }

    resetPlayer() {
        const cam = this.engine.camera;
        cam.position.set(11, 1.7, 11);            // SE corner, far from the rival spawns
        cam.rotation.set(0, Math.PI / 4, 0);      // looking toward the middle of the room
        this.engine.velocity.set(0, 0, 0);
    }

    setupMatchFlow() {
        document.getElementById('restart-btn').addEventListener('click', () => this.restartMatch());
        document.getElementById('endgame-btn').addEventListener('click', () => this.endGame());
        document.getElementById('close-finale').addEventListener('click', () => this.restartMatch());
        document.getElementById('next-level-btn').addEventListener('click', () => {
            gameState.level += 1;      // harder rivals, harder DSA, new powers
            this.restartMatch();
        });
        document.getElementById('finale-menu').addEventListener('click', () => this.endGame());

        document.addEventListener('matchWon', () => this.handleMatchWon());
        document.addEventListener('playerSolvedNote', () => {
            const bar = document.getElementById('ability-name-label');
            void bar;
        });

        // Shoot with LEFT CLICK (hold to keep firing) or the Q key.
        this.fireHeld = false;
        document.addEventListener('mousedown', (e) => {
            if (e.button !== 0 || this.state !== 'playing') return;
            if (!this.engine.isLocked || this.engine.isUIOpen()) return;
            this.fireHeld = true;
            this.enemySystem.playerFire();
        });
        document.addEventListener('mouseup', (e) => { if (e.button === 0) this.fireHeld = false; });
        document.addEventListener('keydown', (e) => {
            if (e.code !== 'KeyQ' || this.state !== 'playing' || this.engine.isUIOpen()) return;
            this.enemySystem.playerFire();
        });
    }

    handleMatchWon() {
        if (this.state !== 'playing') return;
        this.state = 'won';
        const level = this.levelManager.currentLevel;
        const lvl = gameState.level;
        const title = document.getElementById('finale-title');
        if (title) title.textContent = `LEVEL ${lvl} COMPLETE — LAST ONE STANDING`;
        const next = document.getElementById('next-level-btn');
        if (next) {
            const cfg = getLevelConfig(lvl + 1);
            next.textContent = `NEXT: LEVEL ${lvl + 1}`;
            const note = document.getElementById('next-level-note');
            if (note) note.textContent = `Level ${lvl + 1}: ${cfg.botCount} rivals, sharper enemies, harder DSA questions, ${cfg.noteCount} notes with new powers.`;
        }
        if (level) { level.unlockExit(); level.openFinaleModal(); }
        this.releaseMouse();
    }

    // Reset health, powers, bots, notes, objectives and position; keep the chosen DSA path.
    async restartMatch() {
        document.getElementById('death-overlay').classList.add('hidden');
        document.getElementById('finale-overlay').classList.add('hidden');
        document.getElementById('ability-unlocked-banner').classList.add('hidden');
        this.terminal.hide();
        this.releaseMouse();

        gameState.reset();
        this.abilitySystem.reset();
        this.engine.frozen = false;
        this.resetPlayer();
        matchHUD.reset();
        await this.levelManager.loadLevel('Level1');   // rebuilds the room and spawns fresh bots (current level)
        this.resetPlayer();
        this.updateLevelBadge();
        this.state = 'playing';
    }

    // Back to the main menu (topic select); the next pick starts a fresh match.
    async endGame() {
        document.getElementById('death-overlay').classList.add('hidden');
        document.getElementById('finale-overlay').classList.add('hidden');
        document.getElementById('ability-unlocked-banner').classList.add('hidden');
        this.terminal.hide();
        this.releaseMouse();

        this.state = 'menu';
        this.enemySystem.freeze(true);
        gameState.reset();
        this.abilitySystem.reset();
        this.engine.frozen = false;
        gameState.selectedTopic = null;
        gameState.selectedDifficulty = null;
        gameState.level = 1;
        this.showTopicStep();
        document.getElementById('ability-row').style.display = 'none';
        document.getElementById('dsa-path-badge').textContent = 'DSA PATH: NOT SELECTED';
        matchHUD.reset();
        await this.levelManager.loadLevel('Level1');
        this.enemySystem.freeze(true);   // bots stay idle behind the menu
        this.resetPlayer();
        document.getElementById('topic-select-overlay').classList.remove('hidden');
    }

    async startGame() {
        this.started = true;
        this.resetPlayer();
        await this.levelManager.loadLevel('Level1');
        this.updateLevelBadge();
        this.state = 'playing';

        document.addEventListener('keydown', (e) => this.interaction.handleInput(e));
        document.addEventListener('keydown', (e) => {
            if (e.code === 'KeyF' && this.state === 'playing' && !this.engine.isUIOpen()) this.abilitySystem.activate();
            // 1-5 switch between the powers earned this level
            if (/^Digit[1-5]$/.test(e.code) && this.state === 'playing' && !this.engine.isUIOpen()) {
                this.abilitySystem.selectSlot(Number(e.code.slice(5)) - 1);
            }
        });

        this.animate();
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = performance.now();
        const delta = (time - this.lastTime) / 1000;
        this.lastTime = time;

        // Apply speed boost power modifier if active
        const baseSpeed = 4.0;
        const speed = this.abilitySystem.isSpeedBoostActive() ? baseSpeed * (this.abilitySystem.fx.speedMult || 1.8) : baseSpeed;
        this.engine.moveSpeed = speed;
        this.engine.frozen = this.state === 'playing' && this.abilitySystem.isStunned();

        this.engine.update(delta);
        this.interaction.update();
        this.levelManager.update(delta);
        this.enemySystem.update(delta);
        if (this.fireHeld && this.state === 'playing' && this.engine.isLocked && !this.engine.isUIOpen()) this.enemySystem.playerFire();
        this.updateWeaponHUD();
        this.updateViewModel(delta);
        this.updateAbilityCooldownUI();
        this.engine.render();
    }

    updateViewModel(delta) {
        const vm = this.viewModel;
        if (!vm) return;
        vm.userData.recoil = Math.max(0, (vm.userData.recoil || 0) - delta * 7);
        const r = vm.userData.recoil;
        vm.position.set(vm.userData.rest.x, vm.userData.rest.y + r * 0.02, vm.userData.rest.z + r * 0.08);
        vm.rotation.x = r * 0.18;
        vm.visible = (this.state === 'playing' || this.state === 'won') && this.enemySystem.player.hasPower;
    }

    updateWeaponHUD() {
        const el = document.getElementById('weapon-status');
        if (!el) return;
        const armed = this.enemySystem.player.hasPower;
        const atk = this.enemySystem.player.attack;
        const text = armed
            ? `${atk ? atk.name.toUpperCase() : 'BLASTER'} READY — LEFT CLICK (hold) or Q to shoot  |  F = power  |  1-5 = switch power`
            : 'BLASTER LOCKED — find a note, decode it to unlock';
        if (el.textContent !== text) {
            el.textContent = text;
            el.classList.toggle('locked', !armed);
        }
        el.style.display = this.state === 'playing' ? '' : 'none';
    }

    updateLevelBadge() {
        const badge = document.getElementById('level-badge');
        if (!badge) return;
        const cfg = getLevelConfig(gameState.level);
        const diff = effectiveDifficulty(gameState.selectedDifficulty, gameState.level);
        badge.textContent = `LEVEL ${cfg.level} — DSA: ${String(diff).toUpperCase()}`;
    }

    updateAbilityCooldownUI() {
        const fill = document.getElementById('ability-cooldown-fill');
        if (!fill) return;
        const def = this.abilitySystem.getActiveDef();
        const label = document.getElementById('ability-name-label');
        if (label) {
            const t = def ? def.name.toUpperCase() : 'NO POWER';
            if (label.textContent !== t) label.textContent = t;
        }
        this.updatePowerList();
        if (!def) { fill.style.width = '0%'; return; }
        const remaining = this.abilitySystem.getCooldownRemaining();
        const pct = gameState.hasAbility(def.id) ? 100 - (remaining / this.abilitySystem.getEffectiveCooldownMs()) * 100 : 0;
        fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    }

    // Small list of the player's own powers (slot number, name, cooldown). Rebuilt only when it changes.
    updatePowerList() {
        const box = document.getElementById('power-list');
        if (!box) return;
        const keys = this.abilitySystem.ownedKeys();
        const sel = this.abilitySystem.selected;
        const sig = keys.join(',') + '|' + sel;
        if (box.dataset.sig !== sig) {
            box.dataset.sig = sig;
            box.textContent = '';
            keys.forEach((k, i) => {
                const row = document.createElement('div');
                row.className = 'pw-item' + (k === sel ? ' sel' : '');
                row.dataset.key = k;
                const n = document.createElement('span'); n.className = 'pw-key'; n.textContent = String(i + 1);
                const nm = document.createElement('span'); nm.className = 'pw-name'; nm.textContent = POWERS[k].name;
                nm.title = POWERS[k].desc;
                const cd = document.createElement('span'); cd.className = 'pw-cd';
                cd.appendChild(document.createElement('i'));
                row.append(n, nm, cd);
                box.appendChild(row);
            });
        }
        const now = performance.now();
        box.querySelectorAll('.pw-item').forEach(row => {
            const a = gameState.abilities[row.dataset.key];
            if (!a) return;
            const total = a.cooldownMs || 1;
            const rem = Math.max(0, a.cooldownUntil - now);
            row.querySelector('i').style.width = (100 - Math.min(100, rem / total * 100)) + '%';
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    initOffline();   // service worker + offline status (never blocks the game)
    new Game();
});
