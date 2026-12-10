// EnemySystem.js — AI *players* (formerly security drones).
// Bots look like humans, wander the map looking for notes, "solve" DSA challenges over real
// time (never instantly), gain the same powers the player gets, and fight / hide / die.
// They only know what they can see or hear — never the player's exact position.

import * as THREE from 'three';
import { gameState } from './GameState.js';
import { audioSystem } from './AudioSystem.js';
import { createFx } from './AbilitySystem.js';
import { getLevelConfig, ATTACK_TIERS, POWERS, promoteTier, scaleTier } from './LevelProgression.js';
import { matchHUD } from './MatchHUD.js';
import {
    createHuman, animateHuman, flinch, ghostify, createNameTag, updateNameTag, disposeObject
} from './HumanModel.js';

const TOPICS = ['arrays', 'strings', 'searching', 'sorting', 'stack_queue', 'recursion', 'graphs'];
const NAME_POOL = ['Jett', 'NovaX', 'ByteMe', 'Rhea', 'Zed', 'Mira', 'Axel', 'Kiran', 'Luna', 'Vex'];
const LANGS = ['PYTHON', 'C++', 'JAVA', 'JS', 'C'];

export const TUNING = {
    botCount: 3,
    maxHealth: 100,
    graceMs: 0,               // (unused) nobody is armed until they decode a note
    viewRange: 20,
    viewFovCos: Math.cos(65 * Math.PI / 180),   // 130° field of view
    noteSightRange: 5.5,
    stealthSightRange: 2.2,
    memoryMs: 7000,
    noiseRadius: 18,
    bulletRange: 26,
    playerDamage: 12,
    playerFireMs: 350,
    headshotMult: 1.5,
    botRespawnMs: 8000,       // a killed bot sits out this long, then re-enters the SAME match (not instantly)
    botRespawnJitterMs: 2000,
    oneShotKill: true,        // once armed (a note decoded), a single hit is lethal — for the player and for bots
    secondNoteSolveMult: 1.15
};

// Skill tiers → different solving speeds, accuracy and temperament.
const TIERS = {
    rookie:  { label: 'ROOKIE',  stars: 1, solve: [60, 85], fail: 0.40, reaction: 0.55, spread: 6.5, fireMs: 900, dmg: 7, speed: 3.2, aggr: 0.35, hunt: 0.25 },
    veteran: { label: 'VETERAN', stars: 2, solve: [40, 58], fail: 0.28, reaction: 0.38, spread: 4.2, fireMs: 650, dmg: 8, speed: 3.6, aggr: 0.60, hunt: 0.50 },
    elite:   { label: 'ELITE',   stars: 3, solve: [26, 38], fail: 0.15, reaction: 0.24, spread: 2.6, fireMs: 520, dmg: 9, speed: 3.9, aggr: 0.85, hunt: 0.80 }
};

const rand = (a, b) => a + Math.random() * (b - a);
const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};
const angDiff = (a, b) => {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
};

class EnemySystem {
    constructor(scene, camera, interaction, abilitySystemGetter, arena) {
        this.scene = scene;
        this.camera = camera;
        this.interaction = interaction;
        this.getAbilitySystem = abilitySystemGetter;
        this.arena = arena;

        this.bots = [];        // alive bots (dead bots are removed from the active match)
        this.roster = [];      // every bot spawned this match (for the scoreboard)
        this.corpses = [];
        this.pendingRespawns = [];   // killed bots waiting to re-enter the match
        this.spawns = [];
        this.effects = [];     // tracers, sparks, pulse rings
        this.notes = [];
        this.matchActive = false;
        this.frozen = true;
        this.matchId = 0;
        this.matchStartAt = 0;
        this.playerNextShot = 0;
        this.sbTimer = 0;
        this.viewModel = null;

        const es = this;
        this.player = {
            id: 'player',
            name: 'YOU',
            isPlayer: true,
            alive: true,
            solved: new Set(),
            kills: 0,
            hasPower: false,
            attack: null,        // attack tier granted by the level's first note
            topic: null,
            get fx() { return es.getAbilitySystem().fx; },
            get health() { return gameState.playerHealth; },
            get maxHealth() { return gameState.playerMaxHealth; },
            getPos: () => camera.position,
            getFacing: () => {
                const d = new THREE.Vector3();
                camera.getWorldDirection(d);
                d.y = 0;
                if (d.lengthSq() < 1e-6) d.set(0, 0, -1);
                return d.normalize();
            }
        };
    }

    // ------------------------------------------------------------------ helpers
    getAbility() { return this.getAbilitySystem(); }

    allCombatants() {
        return this.player.alive ? [this.player, ...this.bots] : [...this.bots];
    }

    getRivals(caster) {
        return this.allCombatants().filter(c => c !== caster && c.alive);
    }

    dist2D(a, b) {
        const pa = a.getPos(), pb = b.getPos();
        return Math.hypot(pa.x - pb.x, pa.z - pb.z);
    }

    getDrones() { return this.bots; }   // legacy name

    inGrace() {
        return performance.now() - this.matchStartAt < TUNING.graceMs;
    }

    // ------------------------------------------------------------------ match lifecycle
    beginMatch({ notes, spawns, playerTopic, level = 1 }) {
        this.clearAll();
        this.levelCfg = getLevelConfig(level);
        this.matchId++;
        this.notes = notes;
        this.spawns = spawns;
        this.pendingRespawns = [];
        this.matchActive = true;
        this.frozen = false;
        this.matchStartAt = performance.now();
        this.playerNextShot = 0;
        this._announcedClear = false;

        const p = this.player;
        p.alive = true;
        p.solved = new Set();
        p.kills = 0;
        p.hasPower = false;
        p.attack = null;
        p.topic = playerTopic;

        const botCount = this.levelCfg.botCount;
        const names = shuffle(NAME_POOL).slice(0, botCount);
        const tiers = shuffle(['rookie', 'veteran', 'elite']);
        const topics = shuffle(TOPICS.filter(t => t !== playerTopic)).slice(0, botCount);

        for (let i = 0; i < botCount; i++) {
            this.spawnBot(names[i], tiers[i % tiers.length], topics[i], spawns[i % spawns.length], i);
        }

        matchHUD.reset();
        matchHUD.feed(`LEVEL ${this.levelCfg.level} — ${botCount} rivals. Nobody is armed: decode notes to earn your weapon and powers!`, 'info');
        matchHUD.toast(`LEVEL ${this.levelCfg.level} — FIND A NOTE: each decoded note gives you a new power (the first arms your weapon)`, 4200);
        this.refreshScoreboard();
    }

    spawnBot(name, tierKey, topic, spawn, index) {
        // Same level table the player follows: higher levels promote and sharpen every bot.
        const cfg = this.levelCfg || getLevelConfig(1);
        const tier = scaleTier(TIERS[promoteTier(tierKey, cfg.minTier)], cfg);
        const human = createHuman();
        human.root.position.set(spawn.x, 0, spawn.z);
        const tag = createNameTag(name);
        human.root.add(tag);
        this.scene.add(human.root);

        const yaw = Math.random() * Math.PI * 2;   // random heading: they have to look around to find things
        human.root.rotation.y = yaw;

        const bot = {
            id: 'bot' + index,
            name,
            isPlayer: false,
            alive: true,
            tierKey,
            tier,
            lang: LANGS[Math.floor(Math.random() * LANGS.length)],
            topic,
            hasPower: false,       // armed: set by the first note, exactly like the player
            attack: null,
            fireScale: 1,
            powers: [],            // active powers earned from notes: { def, readyAt }
            health: TUNING.maxHealth,
            maxHealth: TUNING.maxHealth,
            kills: 0,
            fx: createFx(),
            human,
            tag,
            pos: new THREE.Vector3(spawn.x, 0, spawn.z),
            yaw,
            state: 'explore',
            stateSince: performance.now(),
            solved: new Set(),
            knownNotes: new Set(),
            skipNote: {},
            targetNote: null,
            solve: null,
            goal: null,
            memory: new Map(),
            decoyBelief: new Map(),
            heard: null,
            threat: null,
            aimPos: null,
            visited: new Map(),
            nextPerceiveAt: performance.now() + rand(200, 600),
            nextThinkAt: performance.now() + rand(300, 900),
            nextGoalCheckAt: 0,
            nextShotAt: 0,
            nextAimUpdate: 0,
            strafeDir: 1,
            strafeUntil: 0,
            lastHitAt: -99999,
            hideSpot: null,
            hideUntil: 0,
            investigateUntil: 0,
            arrivedAt: 0,
            pauseUntil: 0,
            huntRoll: undefined,
            huntUntil: 0,
            waitSince: 0,
            stuckPos: spawn.x + ',' + spawn.z,
            stuckT: 0,
            avoidSign: Math.random() < 0.5 ? 1 : -1,
            lastMoved: 0,
            failedAttempts: 0,
            getPos() { return this.pos; },
            getFacing() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
        };
        this.bots.push(bot);
        this.roster.push(bot);
        return bot;
    }

    clearAll() {
        this.bots.forEach(b => disposeObject(b.human.root));
        this.corpses.forEach(c => disposeObject(c.root));
        this.effects.forEach(e => { if (e.obj) disposeObject(e.obj); });
        this.allCombatantsForDecoys().forEach(c => this.removeDecoy(c));
        this.bots = [];
        this.roster = [];
        this.corpses = [];
        this.pendingRespawns = [];
        this.effects = [];
        this.notes = [];
        this.matchActive = false;
        this.frozen = true;
    }

    allCombatantsForDecoys() {
        return [this.player, ...this.roster].filter(c => c && c.fx);
    }

    freeze(on) { this.frozen = on; }

    // ------------------------------------------------------------------ notes / progression
    completeNote(who, noteIndex) {
        const note = this.notes[noteIndex];
        if (!note || !this.matchActive || !who.alive || note.solvedBy.has(who.id)) return null;

        note.solvedBy.add(who.id);
        who.solved.add(noteIndex);
        note.solvers.delete(who.id);

        const first = note.firstSolver === null;
        if (first) note.firstSolver = who.id;
        const count = who.solved.size;
        const label = `NOTE 0${noteIndex + 1}`;

        // Level reward for the Nth note solved (same table for the player and every bot).
        const reward = this.levelCfg.rewards[count - 1];
        let powerName = '';
        if (reward && reward.type === 'attack') {
            const atk = ATTACK_TIERS[reward.tier];
            who.hasPower = true;
            who.attack = atk;
            who.fireScale = atk.fireMs / ATTACK_TIERS[1].fireMs;
            powerName = atk.name;
        } else if (reward && reward.type === 'power') {
            const def = POWERS[reward.key];
            powerName = def.name;
            if (who.isPlayer) this.getAbility().grantPower(reward.key);
            else who.powers.push({ def, readyAt: performance.now() + 800 });
        }

        // Race feedback: a rival cracked it while the player was still working on it.
        if (!who.isPlayer && note.solvers.has('player')) {
            matchHUD.toast(`A rival cracked this note${first ? ' first' : ''} — keep going, you can still decode it!`, 2600);
            audioSystem.playBeep(400, 'sawtooth', 0.12);
        }

        if (first) {
            if (who.isPlayer) gameState.healPlayer(gameState.playerMaxHealth);
            else who.health = who.maxHealth;
        }

        // Rivals' progress is private: only the player's own notes / powers are announced.
        if (who.isPlayer) {
            matchHUD.feed(`YOU solved ${label}${first ? ' FIRST' : ''} — ${powerName.toUpperCase()}${first ? ' (+full heal)' : ''}`, 'you');
            const gain = reward && reward.type === 'attack' ? ` — WEAPON ARMED: ${powerName.toUpperCase()}` : ` — NEW POWER: ${powerName.toUpperCase()}`;
            matchHUD.toast((first ? `YOU SOLVED ${label} FIRST!` : `${label} SOLVED`) + gain, 2800);
            document.dispatchEvent(new CustomEvent('playerSolvedNote', { detail: { noteIndex, count, first } }));
        }
        this.refreshScoreboard();
        this.checkVictory();
        return { first, count };
    }

    checkVictory() {
        if (!this.matchActive || !this.player.alive) return;
        if (this.bots.length > 0) return;
        if (this.player.solved.size >= this.notes.length) {
            this.matchActive = false;
            this.frozen = true;
            document.dispatchEvent(new CustomEvent('matchWon'));
        } else if (!this._announcedClear) {
            this._announcedClear = true;
            matchHUD.toast('ALL RIVALS DOWN — decode the remaining note(s) before they re-enter!', 3500);
            document.dispatchEvent(new CustomEvent('rivalsCleared'));
        }
    }

    // ------------------------------------------------------------------ combat
    damage(target, amount, attacker, opts = {}) {
        if (!this.matchActive || !target.alive || amount <= 0) return 0;
        if (this.inGrace()) return 0;
        // Nobody can hurt anybody until they have decoded a note (weapon + power unlock together)
        if (attacker && !attacker.hasPower) return 0;
        const now = performance.now();

        const pierce = !!(attacker && attacker.attack && attacker.attack.pierce);
        if (target.fx.shieldUntil > now && !pierce) {
            this.spark(target.getPos(), 0x66ccff, target.isPlayer ? 1.4 : 1.2);
            if (target.isPlayer) audioSystem.playBeep(1400, 'triangle', 0.06, 0.08);
            return 0;
        }

        if (target.isPlayer) {
            // record the killer BEFORE the health event fires so the death screen can name them
            if (gameState.playerHealth - amount <= 0) this.player.killedBy = attacker ? attacker.name : 'unknown';
            const hp = gameState.damagePlayer(amount, attacker ? attacker.name : null);
            matchHUD.flashDamage();
            audioSystem.playBeep(150, 'sawtooth', 0.15, 0.15);
            if (hp <= 0) {
                target.alive = false;
                if (attacker && !attacker.isPlayer) attacker.kills++;
                matchHUD.feed(`${attacker ? attacker.name : 'Someone'} eliminated YOU`, 'kill');
                this.matchActive = false;
                this.refreshScoreboard();
            }
            return amount;
        }

        // bot target
        target.health -= amount;
        target.lastHitAt = now;
        flinch(target.human);
        if (attacker) {
            // Being shot reveals roughly where it came from.
            const ap = attacker.getPos();
            const fuzz = 1.2;
            this.remember(target, attacker, new THREE.Vector3(ap.x + rand(-fuzz, fuzz), 0, ap.z + rand(-fuzz, fuzz)), now, false);
            target.heard = { pos: new THREE.Vector3(ap.x, 0, ap.z), t: now, handled: false };
        }
        if (target.health <= 0) {
            this.killBot(target, attacker);
        }
        return amount;
    }

    killBot(bot, killer) {
        if (!bot.alive) return;
        bot.alive = false;
        bot.health = 0;
        this.bots = this.bots.filter(b => b !== bot);
        // Its decoded notes are forgotten: after re-entering it starts from scratch, like a restarted player.
        this.notes.forEach(n => { n.solvers.delete(bot.id); n.solvedBy.delete(bot.id); });
        this.removeDecoy(bot);

        if (killer) killer.kills = (killer.kills || 0) + 1;
        matchHUD.feed(`${killer ? killer.name : 'Someone'} eliminated ${bot.name}`, 'kill');
        // Not permanent and not instant: it re-enters the same match after a short delay.
        this.pendingRespawns.push({
            old: bot,
            at: performance.now() + TUNING.botRespawnMs + Math.random() * TUNING.botRespawnJitterMs
        });
        audioSystem.playBeep(500, 'square', 0.15, 0.12);

        // Visual: collapse then fade; the bot is already out of the active match.
        bot.human.reveal.visible = false;
        bot.human.root.remove(bot.tag);
        this.corpses.push({ root: bot.human.root, t: 0 });

        this.refreshScoreboard();
        this.checkVictory();
    }

    // Hitscan used by the player and bots. Returns what was hit.
    fireShot(shooter, origin, dir, dmg, muzzle) {
        if (!shooter.hasPower) return null;   // weapon is locked until the shooter decodes a note
        const A = shooter.attack ? shooter.attack.range : TUNING.bulletRange;
        const h = Math.hypot(dir.x, dir.z) || 1e-6;
        const hx = dir.x / h, hz = dir.z / h, slope = dir.y / h;

        let best = { s: this.arena.rayDistance(origin.x, origin.z, hx, hz, A), target: null, decoy: null, y: 0 };

        const rayCircle = (cx, cz, r) => {
            const ox = origin.x - cx, oz = origin.z - cz;
            const b = ox * hx + oz * hz;
            const c = ox * ox + oz * oz - r * r;
            const disc = b * b - c;
            if (disc < 0) return null;
            const sq = Math.sqrt(disc);
            let s = -b - sq;
            if (s < 0) s = (-b + sq) > 0 ? 0 : null;
            return s;
        };

        for (const c of this.allCombatants()) {
            if (c === shooter) continue;
            const p = c.getPos();
            const s = rayCircle(p.x, p.z, 0.38);
            if (s === null || s >= best.s) continue;
            const y = origin.y + slope * s;
            if (y < 0 || y > 1.85) continue;
            best = { s, target: c, decoy: null, y };
        }
        for (const c of this.allCombatantsForDecoys()) {
            if (c === shooter || !c.fx.decoy) continue;
            const d = c.fx.decoy;
            const s = rayCircle(d.pos.x, d.pos.z, 0.38);
            if (s === null || s >= best.s) continue;
            const y = origin.y + slope * s;
            if (y < 0 || y > 1.85) continue;
            best = { s, target: null, decoy: c, y };
        }

        const end = new THREE.Vector3(origin.x + hx * best.s, origin.y + slope * best.s, origin.z + hz * best.s);
        this.tracer(muzzle || origin, end, shooter.isPlayer ? 0x7dff9e : 0xffb347);
        this.emitNoise(shooter);

        if (best.target) {
            let d = dmg;
            const crit = best.y > 1.48;
            if (crit) d *= TUNING.headshotMult;
            // One-shot kill: any hit from an armed shooter is lethal (damage() still blocks it for a
            // Kinetic Shield, unarmed shooters, grace time and finished matches).
            if (TUNING.oneShotKill) d = Math.max(d, best.target.maxHealth, best.target.health) + 1;
            const dealt = this.damage(best.target, d, shooter);
            if (shooter.isPlayer) matchHUD.hitMarker(!best.target.alive);
            if (dealt > 0) this.spark(end, 0xff4040, 0.8);
        } else if (best.decoy) {
            this.hitDecoy(best.decoy);
            this.spark(end, 0x33ffcc, 0.8);
        } else {
            this.spark(end, 0xffffff, 0.5);
        }
        return best;
    }

    playerFire() {
        const now = performance.now();
        const p = this.player;
        if (!this.matchActive || this.frozen || !p.alive || now < this.playerNextShot) return false;
        if (p.fx.stunUntil > now) return false;
        if (!p.hasPower) {
            this.playerNextShot = now + 600;
            matchHUD.toast('WEAPON LOCKED — find a note and decode it first', 1800);
            audioSystem.playBeep(200, 'square', 0.08, 0.06);
            return false;
        }
        this.playerNextShot = now + (p.attack ? p.attack.fireMs : TUNING.playerFireMs);

        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const origin = this.camera.position.clone();
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
        const muzzle = origin.clone().addScaledVector(dir, 0.7).addScaledVector(right, 0.2);
        muzzle.y -= 0.18;
        const dmg = TUNING.playerDamage * (p.fx.overdriveUntil > now ? 2 : 1);
        this.fireShot(p, origin, dir, dmg, muzzle);
        audioSystem.playBeep(520, 'square', 0.06, 0.08);
        if (this.viewModel) this.viewModel.userData.recoil = 1;
        return true;
    }

    emitNoise(shooter) {
        const sp = shooter.getPos();
        const now = performance.now();
        for (const b of this.bots) {
            if (b === shooter || !b.alive) continue;
            const d = Math.hypot(b.pos.x - sp.x, b.pos.z - sp.z);
            if (d > TUNING.noiseRadius) continue;
            const chance = b.state === 'solve' ? 0.45 : 0.85;
            if (Math.random() > chance) continue;
            const j = 2.2;
            b.heard = { pos: new THREE.Vector3(sp.x + rand(-j, j), 0, sp.z + rand(-j, j)), t: now, handled: false };
        }
        if (!shooter.isPlayer) {
            // let the player hear gunfire with distance falloff
            const pp = this.camera.position;
            const d = Math.hypot(pp.x - sp.x, pp.z - sp.z);
            audioSystem.playBeep(330, 'square', 0.05, Math.max(0.015, 0.1 - d * 0.008));
        }
    }

    // Called after any power cast: bots that can currently see the caster learn it has a power.
    noteCast(caster) {
        const now = performance.now();
        for (const b of this.bots) {
            if (b === caster) continue;
            const mem = b.memory.get(caster.id);
            if (mem && mem.visible) mem.sawPower = true;
        }
    }

    // ------------------------------------------------------------------ decoys / effects
    spawnDecoy(caster, ms) {
        this.removeDecoy(caster);
        const h = createHuman({ shirt: 0x33ccff, skin: 0x99ddee, hair: 0x33ccff, pants: 0x33ccff });
        ghostify(h, 0x33ccff);
        const p = caster.getPos();
        h.root.position.set(p.x, 0, p.z);
        const f = caster.getFacing();
        h.root.rotation.y = Math.atan2(f.x, f.z);
        this.scene.add(h.root);
        caster.fx.decoy = { pos: new THREE.Vector3(p.x, 0, p.z), until: performance.now() + ms, hits: 0, human: h, owner: caster };
    }

    removeDecoy(c) {
        if (c && c.fx && c.fx.decoy) {
            disposeObject(c.fx.decoy.human.root);
            c.fx.decoy = null;
        }
    }

    hitDecoy(owner) {
        const d = owner.fx.decoy;
        if (!d) return;
        d.hits++;
        flinch(d.human);
        if (d.hits >= 3) this.removeDecoy(owner);
    }

    pulse(caster, color = 0xffffff, maxScale = 3.5) {
        const p = caster.getPos();
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 28), mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(p.x, 0.05, p.z);
        this.scene.add(ring);
        this.effects.push({ obj: ring, type: 'ring', t: 0, life: 0.55, maxScale });
    }

    tracer(from, to, color) {
        const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
        this.scene.add(line);
        this.effects.push({ obj: line, type: 'tracer', t: 0, life: 0.09 });
    }

    spark(pos, color, size = 1) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.07 * size, 8, 8), mat);
        m.position.copy(pos);
        this.scene.add(m);
        this.effects.push({ obj: m, type: 'spark', t: 0, life: 0.18 });
    }

    updateEffects(dt) {
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const e = this.effects[i];
            e.t += dt;
            const k = e.t / e.life;
            if (e.type === 'ring') {
                const s = 1 + k * e.maxScale;
                e.obj.scale.set(s, s, s);
                e.obj.material.opacity = 0.8 * (1 - k);
            } else if (e.type === 'tracer') {
                e.obj.material.opacity = 0.9 * (1 - k);
            } else if (e.type === 'spark') {
                e.obj.material.opacity = 0.9 * (1 - k);
                e.obj.scale.setScalar(1 + k * 1.5);
            }
            if (k >= 1) {
                disposeObject(e.obj);
                this.effects.splice(i, 1);
            }
        }
        for (let i = this.corpses.length - 1; i >= 0; i--) {
            const c = this.corpses[i];
            c.t += dt;
            const fall = Math.min(1, c.t / 0.45);
            c.root.rotation.x = -fall * (Math.PI / 2);
            c.root.position.y = 0.12 * fall;
            if (c.t > 1.4) {
                disposeObject(c.root);
                this.corpses.splice(i, 1);
            }
        }
    }

    updateDecoys(now) {
        this.allCombatantsForDecoys().forEach(c => {
            const d = c.fx.decoy;
            if (!d) return;
            if (now >= d.until) { this.removeDecoy(c); return; }
            animateHuman(d.human, 0.016, { move: 0, aim: false, work: false, ghost: 0.5 });
        });
    }

    // ------------------------------------------------------------------ perception
    canSee(observer, target, now) {
        if (!target.alive) return { seen: false };
        const op = observer.pos;
        const tp = target.getPos();
        const dx = tp.x - op.x, dz = tp.z - op.z;
        const dist = Math.hypot(dx, dz);

        // Scanner: the caster always knows where the revealed rival is.
        if (target.fx.revealUntil > now && target.fx.revealedBy === observer.id) {
            return { seen: true, pos: new THREE.Vector3(tp.x, 0, tp.z), decoy: false };
        }

        const decoy = target.fx.decoy;
        const stealthy = target.fx.stealthUntil > now;
        const range = stealthy ? TUNING.stealthSightRange : TUNING.viewRange;
        if (dist > range) return { seen: false };

        if (dist > 3) {
            const fx = Math.sin(observer.yaw), fz = Math.cos(observer.yaw);
            const cos = (dx * fx + dz * fz) / dist;
            if (cos < TUNING.viewFovCos) return { seen: false };
        }
        if (!this.arena.hasLOS(op.x, op.z, tp.x, tp.z)) return { seen: false };

        if (decoy && now < decoy.until) {
            if (!observer.decoyBelief.has(decoy)) observer.decoyBelief.set(decoy, Math.random() < 0.75);
            if (observer.decoyBelief.get(decoy)) {
                return { seen: true, pos: new THREE.Vector3(decoy.pos.x, 0, decoy.pos.z), decoy: true };
            }
        }
        return { seen: true, pos: new THREE.Vector3(tp.x, 0, tp.z), decoy: false };
    }

    remember(bot, rival, pos, now, visible) {
        let mem = bot.memory.get(rival.id);
        if (!mem) { mem = { rival, pos, t: now, visible, sawPower: false }; bot.memory.set(rival.id, mem); }
        mem.pos = pos; mem.t = now; mem.visible = visible; mem.rival = rival;
        return mem;
    }

    perceive(bot, now) {
        // rivals
        const rivals = this.getRivals(bot);
        const rivalIds = new Set(rivals.map(r => r.id));
        for (const r of rivals) {
            const res = this.canSee(bot, r, now);
            if (res.seen) {
                const mem = this.remember(bot, r, res.pos, now, true);
                mem.viaDecoy = res.decoy;
            } else {
                const mem = bot.memory.get(r.id);
                if (mem) mem.visible = false;
            }
        }
        // forget dead rivals
        for (const id of Array.from(bot.memory.keys())) {
            if (!rivalIds.has(id)) bot.memory.delete(id);
        }

        // notes: must be looking at them, close enough, with a clear line of sight
        for (const n of this.notes) {
            if (bot.knownNotes.has(n.index)) continue;
            const dx = n.pos.x - bot.pos.x, dz = n.pos.z - bot.pos.z;
            const dist = Math.hypot(dx, dz);
            if (dist > TUNING.noteSightRange) continue;
            const cos = (dx * Math.sin(bot.yaw) + dz * Math.cos(bot.yaw)) / (dist || 1);
            if (cos < TUNING.viewFovCos) continue;
            // note sits on a desk / rack face, so test against the stand point side instead of the paper itself
            if (!this.arena.hasLOS(bot.pos.x, bot.pos.z, n.look.x, n.look.z)) continue;
            bot.knownNotes.add(n.index);
        }
    }

    getThreat(bot, now) {
        let best = null, bestScore = Infinity;
        for (const mem of bot.memory.values()) {
            if (!mem.rival.alive) continue;
            const age = now - mem.t;
            if (!mem.visible && age > TUNING.memoryMs) continue;
            const d = Math.hypot(mem.pos.x - bot.pos.x, mem.pos.z - bot.pos.z);
            const score = (mem.visible ? 0 : 1000 + age) + d;
            if (score < bestScore) {
                bestScore = score;
                best = { mem, rival: mem.rival, visible: mem.visible, pos: mem.pos, dist: d };
            }
        }
        return best;
    }

    countVisible(bot) {
        let n = 0;
        for (const m of bot.memory.values()) if (m.visible && m.rival.alive) n++;
        return n;
    }

    // ------------------------------------------------------------------ decision making
    fightScore(bot, threat, now) {
        if (!bot.hasPower) return -9;          // unarmed → can't fight, only run / hide
        const hpf = bot.health / bot.maxHealth;
        const rv = threat.rival;
        const nVis = this.countVisible(bot);
        let s = hpf * 0.8 + (bot.hasPower ? 0.3 : 0) + (bot.tier.aggr - 0.5) * 0.9 - Math.max(0, nVis - 1) * 0.35;
        if (threat.mem.sawPower && !bot.hasPower) s -= 0.3;
        if (rv.health / rv.maxHealth < 0.4) s += 0.25;
        if (!rv.hasPower) s += 0.35;           // an unarmed target can't hit back
        if (hpf < 0.3) s -= 0.45;
        if (bot.state === 'engage') s += 0.15;
        if (bot.state === 'flee' || bot.state === 'hide') s -= 0.1;
        return s;
    }

    enter(bot, state, opts = {}) {
        if (bot.state === state && !opts.force) return;
        const now = performance.now();
        if (bot.state === 'solve') this.abortSolve(bot);
        bot.state = state;
        bot.stateSince = now;
        bot.goal = opts.goal || null;
        bot.stuckT = 0;
        bot.pauseUntil = 0;
        if (state === 'engage') {
            bot.nextShotAt = now + bot.tier.reaction * 1000 + 150;
            bot.strafeDir = Math.random() < 0.5 ? 1 : -1;
            bot.strafeUntil = now + rand(700, 1700);
            bot.aimPos = null;
        } else if (state === 'flee') {
            this.pickHideSpot(bot, now);
        } else if (state === 'investigate') {
            bot.investigateUntil = now + 7000;
            bot.arrivedAt = 0;
        }
    }

    abortSolve(bot) {
        if (bot.solve) {
            bot.solve.progress *= 0.75;      // interrupted: lose some progress
            bot.solveSaved = bot.solve;
            bot.solve.note.solvers.delete(bot.id);
            bot.solve = null;
        }
    }

    think(bot, now) {
        if (now < bot.nextThinkAt) return;
        bot.nextThinkAt = now + rand(220, 340);

        const grace = this.inGrace();
        const threat = grace ? null : this.getThreat(bot, now);
        bot.threat = threat;
        const recentlyHit = now - bot.lastHitAt < 2500;

        // Busy bots (walking to / reading a note) ignore distant enemies unless provoked.
        const busy = bot.state === 'solve' || bot.state === 'toNote';
        const shotAtRecently = bot.heard && now - bot.heard.t < 2500;
        const provoked = recentlyHit || shotAtRecently;
        // Unarmed bots only care about rivals who are armed; armed bots go after anyone.
        const dangerous = threat && (bot.hasPower || threat.rival.hasPower);
        const relevant = threat && dangerous && (provoked || (threat.visible && threat.dist < (busy ? (bot.hasPower ? 6.5 : 9) : 14)));

        if (threat && relevant && (threat.visible || now - threat.mem.t < 2500)) {
            const fight = this.fightScore(bot, threat, now) > 0.5;
            if (fight) {
                if (bot.state !== 'engage') this.enter(bot, 'engage');
            } else if (threat.visible || recentlyHit) {
                if (bot.state === 'hide') { bot.state = 'flee'; this.pickHideSpot(bot, now); }
                else if (bot.state !== 'flee') this.enter(bot, 'flee');
            }
            return;
        }

        // Heard something (gunfire etc.)
        if (!grace && bot.heard && !bot.heard.handled && now - bot.heard.t < 6000 && bot.state !== 'engage') {
            bot.heard.handled = true;
            const brave = bot.hasPower;          // only an armed bot walks toward gunfire
            if (brave) {
                this.enter(bot, 'investigate', { goal: bot.heard.pos.clone(), force: true });
            } else if (bot.state !== 'solve' || Math.random() < 0.5) {
                bot.threat = { pos: bot.heard.pos, visible: false, dist: 99, mem: { sawPower: false }, rival: { health: 100, maxHealth: 100 } };
                this.enter(bot, 'flee', { force: true });
            }
            return;
        }

        // Leaving a fight / hiding / investigating
        if (bot.state === 'engage') {
            const mem = threat ? threat.mem : null;
            if (mem && mem.pos) this.enter(bot, 'investigate', { goal: mem.pos.clone() });
            else this.chooseActivity(bot, now);
            return;
        }
        if (bot.state === 'hide') {
            if (now >= bot.hideUntil) this.chooseActivity(bot, now);
            return;
        }
        if (bot.state === 'flee') {
            return;   // keep running to cover
        }
        if (bot.state === 'investigate') {
            if (now >= bot.investigateUntil || (bot.arrivedAt && now - bot.arrivedAt > 2200)) this.chooseActivity(bot, now);
            return;
        }

        if (bot.state === 'explore' || bot.state === 'hunt' || bot.state === 'toNote') {
            if (now >= bot.nextGoalCheckAt) {
                bot.nextGoalCheckAt = now + 900;
                this.maybeRetarget(bot, now);
            }
        }
    }

    freeNotes(bot, now) {
        return this.notes.filter(n =>
            bot.knownNotes.has(n.index) && !bot.solved.has(n.index) &&
            !(bot.skipNote[n.index] > now));
    }

    chooseActivity(bot, now) {
        const total = this.notes.length;

        // After gaining a power, aggressive bots may go hunting before the second note.
        if (bot.solved.size >= 1 && bot.solved.size < total && bot.huntRoll === undefined) {
            bot.huntRoll = Math.random() < bot.tier.hunt;
            if (bot.huntRoll) bot.huntUntil = now + rand(15000, 25000);
        }
        if (bot.huntUntil && now < bot.huntUntil) { this.enter(bot, 'hunt', { force: true }); return; }

        const free = this.freeNotes(bot, now);
        if (free.length) {
            free.sort((a, b) => Math.hypot(a.stand.x - bot.pos.x, a.stand.z - bot.pos.z) - Math.hypot(b.stand.x - bot.pos.x, b.stand.z - bot.pos.z));
            bot.targetNote = free[0];
            this.enter(bot, 'toNote', { force: true });
            return;
        }
        if (bot.solved.size >= total) { this.enter(bot, 'hunt', { force: true }); return; }
        if (bot.hasPower && bot.knownNotes.size >= total) { this.enter(bot, 'hunt', { force: true }); return; }
        this.enter(bot, 'explore', { force: true });
    }

    maybeRetarget(bot, now) {
        const total = this.notes.length;
        const hunting = bot.state === 'hunt' && bot.huntUntil && now < bot.huntUntil;
        if (hunting) return;
        if (bot.state === 'hunt' && bot.solved.size >= total) return;
        if (bot.state === 'toNote') return;
        if (this.freeNotes(bot, now).length) this.chooseActivity(bot, now);
    }

    pickHideSpot(bot, now) {
        const th = bot.threat ? bot.threat.pos : (bot.heard ? bot.heard.pos : null);
        const from = th || { x: 0, z: 0 };
        let best = null, bestScore = Infinity;
        for (const s of this.arena.coverSpots) {
            if (this.arena.hasLOS(s.x, s.z, from.x, from.z)) continue;
            const dThreat = Math.hypot(s.x - from.x, s.z - from.z);
            if (dThreat < 3) continue;
            const dBot = Math.hypot(s.x - bot.pos.x, s.z - bot.pos.z);
            const score = dBot + Math.max(0, 6 - dThreat) * 1.5 + Math.random() * 1.2;
            if (score < bestScore) { bestScore = score; best = s; }
        }
        if (!best) {
            // no cover: run to the farthest waypoint
            let far = -1;
            for (const w of this.arena.waypoints) {
                const d = Math.hypot(w.x - from.x, w.z - from.z);
                if (d > far) { far = d; best = w; }
            }
        }
        bot.hideSpot = best ? { x: best.x, z: best.z } : null;
    }

    rollSolveDuration(bot, note, scale = 1) {
        const [lo, hi] = bot.tier.solve;
        const base = rand(lo, hi) * (bot.solved.size >= 1 ? TUNING.secondNoteSolveMult : 1);
        return base * scale;
    }

    // ------------------------------------------------------------------ bot re-entry
    processRespawns(now) {
        if (!this.pendingRespawns.length) return;
        const due = this.pendingRespawns.filter(r => now >= r.at);
        if (!due.length) return;
        this.pendingRespawns = this.pendingRespawns.filter(r => now < r.at);
        due.forEach(r => this.reenterBot(r.old));
    }

    // Spawn point far from the player and the other bots, preferably out of the player's sight.
    pickReentrySpawn() {
        const pp = this.player.getPos();
        let best = null, bestScore = -Infinity;
        for (const s of this.spawns) {
            let score = Math.hypot(s.x - pp.x, s.z - pp.z);
            for (const b of this.bots) score = Math.min(score, Math.hypot(s.x - b.pos.x, s.z - b.pos.z) * 1.5);
            if (this.player.alive && this.arena.hasLOS(pp.x, pp.z, s.x, s.z)) score -= 100;
            if (score > bestScore) { bestScore = score; best = s; }
        }
        return best || this.spawns[0] || { x: 0, z: 0 };
    }

    // The bot comes back as a fresh participant: full health, unarmed, nothing decoded.
    reenterBot(old) {
        const idx = Number(String(old.id).replace('bot', ''));
        const spawn = this.pickReentrySpawn();
        this.roster = this.roster.filter(b => b !== old);
        const bot = this.spawnBot(old.name, old.tierKey, old.topic, spawn, idx);
        bot.kills = old.kills;                                   // the scoreboard tally carries on
        this.bots.forEach(b => b.memory.delete(bot.id));          // others forget what the old one was doing
        this.notes.forEach(n => n.solvedBy.delete(bot.id));
        matchHUD.feed(`${bot.name} re-entered the match`, 'info');
        this.refreshScoreboard();
    }

    // ------------------------------------------------------------------ per-bot update
    update(delta) {
        const dt = Math.min(delta, 0.05);
        this.updateEffects(dt);
        if (!this.matchActive || this.frozen) return;

        const now = performance.now();
        this.processRespawns(now);
        this.updateDecoys(now);

        for (const bot of this.bots.slice()) {
            if (bot.alive) this.updateBot(bot, dt, now);
        }

        this.sbTimer += dt;
        if (this.sbTimer > 1) { this.sbTimer = 0; this.refreshScoreboard(); }
    }

    updateBot(bot, dt, now) {
        const fx = bot.fx;
        const stunned = now < fx.stunUntil;
        let moved = 0;

        if (!stunned) {
            if (now >= bot.nextPerceiveAt) {
                bot.nextPerceiveAt = now + 120 + bot.tier.reaction * 200;
                this.perceive(bot, now);
            }
            this.think(bot, now);

            const speed = bot.tier.speed * (now < fx.speedUntil ? (fx.speedMult || 1.8) : 1);
            switch (bot.state) {
                case 'explore':
                case 'hunt': moved = this.doRoam(bot, dt, now, speed); break;
                case 'toNote': moved = this.doToNote(bot, dt, now, speed); break;
                case 'solve': this.doSolve(bot, dt, now); break;
                case 'engage': moved = this.doEngage(bot, dt, now, speed); break;
                case 'flee': moved = this.doFlee(bot, dt, now, speed * 1.05); break;
                case 'hide': this.doHide(bot, dt, now); break;
                case 'investigate': moved = this.doInvestigate(bot, dt, now, speed); break;
            }
            this.botPowers(bot, now);
        }

        this.syncMesh(bot, dt, now, stunned ? 0 : moved / Math.max(dt, 1e-4) / 4);
    }

    syncMesh(bot, dt, now, moveK) {
        const h = bot.human;
        h.root.position.set(bot.pos.x, 0, bot.pos.z);
        h.root.rotation.y = bot.yaw;
        const stealthy = bot.fx.stealthUntil > now;
        h.gun.visible = bot.hasPower;
        animateHuman(h, dt, {
            move: moveK,
            aim: bot.hasPower && bot.state === 'engage' && bot.threat && bot.threat.visible,
            work: bot.state === 'solve',
            ghost: stealthy ? 0.12 : 1
        });
        h.reveal.visible = bot.fx.revealUntil > now && bot.fx.revealedBy === 'player';
        bot.tag.visible = !stealthy;
        updateNameTag(bot.tag, bot.name, bot.health / bot.maxHealth);
    }

    turnToward(bot, yaw, rate, dt) {
        const d = angDiff(bot.yaw, yaw);
        const step = Math.sign(d) * Math.min(Math.abs(d), rate * dt);
        bot.yaw += step;
    }

    // Walk toward (tx,tz): straight when the way is clear, otherwise along an A* path around
    // the desk / racks / cabinets. Returns distance actually moved.
    moveToward(bot, tx, tz, speed, dt, stop = 0.2, faceMove = true) {
        const dx = tx - bot.pos.x, dz = tz - bot.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= stop) return 0;

        let aimX = tx, aimZ = tz;
        if (!this.arena.hasLOS(bot.pos.x, bot.pos.z, tx, tz, 0.4)) {
            const key = tx.toFixed(1) + ',' + tz.toFixed(1);
            if (!bot.path || bot.pathKey !== key || bot.pathIdx >= bot.path.length) {
                bot.path = this.arena.findPath(bot.pos.x, bot.pos.z, tx, tz, 0.4);
                bot.pathKey = key;
                bot.pathIdx = 0;
            }
            while (bot.pathIdx < bot.path.length - 1 &&
                   Math.hypot(bot.path[bot.pathIdx].x - bot.pos.x, bot.path[bot.pathIdx].z - bot.pos.z) < 0.35) bot.pathIdx++;
            const wp = bot.path[bot.pathIdx];
            if (wp) { aimX = wp.x; aimZ = wp.z; }
        } else {
            bot.path = null;
        }

        const adx = aimX - bot.pos.x, adz = aimZ - bot.pos.z;
        const ad = Math.hypot(adx, adz) || 1;
        const step = Math.min(speed * dt, ad);
        const before = bot.pos.clone();
        bot.pos.x += (adx / ad) * step;
        bot.pos.z += (adz / ad) * step;
        this.arena.resolve(bot.pos, 0.38);
        if (faceMove) this.turnToward(bot, Math.atan2(adx, adz), 8, dt);

        const moved = Math.hypot(bot.pos.x - before.x, bot.pos.z - before.z);

        // genuinely stuck (e.g. pushed by something) → drop goal and recompute next time
        bot.stuckT += dt;
        if (bot.stuckT > 1.5) {
            const k = bot.pos.x.toFixed(1) + ',' + bot.pos.z.toFixed(1);
            if (k === bot.stuckPos) { bot.goal = null; bot.path = null; }
            bot.stuckPos = k;
            bot.stuckT = 0;
        }
        return moved;
    }

    // --- roaming (explore / hunt) ---
    doRoam(bot, dt, now, speed) {
        if (now < bot.pauseUntil) {
            bot.yaw += Math.sin(now / 350) * dt * 0.8;   // look around
            return 0;
        }
        if (!bot.goal) bot.goal = this.pickRoamGoal(bot, now);
        const g = bot.goal;
        const moved = this.moveToward(bot, g.x, g.z, speed * 0.92, dt, 0.5);
        if (Math.hypot(g.x - bot.pos.x, g.z - bot.pos.z) <= 0.55) {
            bot.goal = null;
            bot.pauseUntil = now + rand(250, 900);
        }
        return moved;
    }

    pickRoamGoal(bot, now) {
        if (bot.state === 'hunt') {
            // follow stale intel: last known positions, then noises. Never the live player position.
            let best = null;
            for (const m of bot.memory.values()) {
                if (!m.rival.alive || m.visible) continue;
                const age = now - m.t;
                if (age < 20000 && (!best || m.t > best.t)) best = m;
            }
            if (best) return { x: best.pos.x, z: best.pos.z };
            if (bot.heard && now - bot.heard.t < 15000) return { x: bot.heard.pos.x, z: bot.heard.pos.z };
        }
        const wps = this.arena.waypoints;
        let best = null, bestScore = -Infinity;
        for (let i = 0; i < 6; i++) {
            const idx = Math.floor(Math.random() * wps.length);
            const w = wps[idx];
            const last = bot.visited.get(idx) || 0;
            const d = Math.hypot(w.x - bot.pos.x, w.z - bot.pos.z);
            const fresh = (now - last) / 1000;
            const score = Math.min(fresh, 60) - d * 0.35 + Math.random() * 3 + (d < 1.5 ? -20 : 0);
            if (score > bestScore) { bestScore = score; best = { x: w.x, z: w.z, idx }; }
        }
        if (best) bot.visited.set(best.idx, now);
        return best;
    }

    // --- walking to / reading a note ---
    doToNote(bot, dt, now, speed) {
        const note = bot.targetNote;
        if (!note || bot.solved.has(note.index)) { this.chooseActivity(bot, now); return 0; }

        bot.waitSince = 0;

        const moved = this.moveToward(bot, note.stand.x, note.stand.z, speed, dt, 0.3);
        if (Math.hypot(note.stand.x - bot.pos.x, note.stand.z - bot.pos.z) <= 0.45) {
            note.solvers.add(bot.id);   // several solvers may decode the same note at once
            const saved = bot.solveSaved && bot.solveSaved.note === note ? bot.solveSaved : null;
            bot.solve = saved || {
                note, progress: 0, attempt: 1,
                duration: this.rollSolveDuration(bot, note)
            };
            bot.solveSaved = null;
            const state = bot.state;
            bot.state = 'solve';
            bot.stateSince = now;
            matchHUD.feed(`${bot.name} is decoding a note (${bot.lang})`, 'info');
            void state;
        }
        return moved;
    }

    doSolve(bot, dt, now) {
        const s = bot.solve;
        if (!s) { this.chooseActivity(bot, now); return; }
        this.turnToward(bot, Math.atan2(s.note.pos.x - bot.pos.x, s.note.pos.z - bot.pos.z), 6, dt);
        s.progress += dt;
        if (s.progress < s.duration) return;

        // Attempt finished: it may fail (wrong answer / compile error) and need another go.
        const failP = s.attempt === 1 ? bot.tier.fail : bot.tier.fail * 0.5;
        if (Math.random() < failP) {
            s.attempt++;
            s.progress = 0;
            s.duration = this.rollSolveDuration(bot, s.note, 0.5);
            bot.failedAttempts++;
            return;
        }
        const note = s.note;
        bot.solve = null;
        bot.targetNote = null;
        this.completeNote(bot, note.index);
        this.chooseActivity(bot, now);
    }

    // --- combat movement ---
    doEngage(bot, dt, now, speed) {
        const th = bot.threat;
        if (!th) { this.chooseActivity(bot, now); return 0; }

        if (th.visible && now >= bot.nextAimUpdate) {
            bot.nextAimUpdate = now + bot.tier.reaction * 350;
            bot.aimPos = th.pos.clone();
        }
        if (!bot.aimPos) bot.aimPos = th.pos.clone();
        const tp = bot.aimPos;
        const dx = tp.x - bot.pos.x, dz = tp.z - bot.pos.z;
        const dist = Math.hypot(dx, dz);
        this.turnToward(bot, Math.atan2(dx, dz), 9, dt);

        let moved = 0;
        if (!th.visible) {
            moved = this.moveToward(bot, tp.x, tp.z, speed, dt, 1.5, false);
        } else if (dist > 9) {
            moved = this.moveToward(bot, tp.x, tp.z, speed, dt, 8, false);
        } else if (dist < 3.5) {
            moved = this.moveToward(bot, bot.pos.x - dx / (dist || 1) * 3, bot.pos.z - dz / (dist || 1) * 3, speed * 0.9, dt, 0.1, false);
        } else {
            if (now > bot.strafeUntil) { bot.strafeDir *= -1; bot.strafeUntil = now + rand(700, 1900); }
            const px = -dz / (dist || 1) * bot.strafeDir, pz = dx / (dist || 1) * bot.strafeDir;
            moved = this.moveToward(bot, bot.pos.x + px * 2, bot.pos.z + pz * 2, speed * 0.75, dt, 0.1, false);
        }

        // shoot (only once the bot has unlocked its weapon)
        if (bot.hasPower && th.visible && dist < 17 && now >= bot.nextShotAt) {
            const fwd = Math.atan2(dx, dz);
            if (Math.abs(angDiff(bot.yaw, fwd)) < 0.6 && this.arena.hasLOS(bot.pos.x, bot.pos.z, tp.x, tp.z)) {
                this.botFire(bot, tp, dist, now);
                bot.nextShotAt = now + bot.tier.fireMs * bot.fireScale * rand(0.85, 1.25);
            }
        }
        return moved;
    }

    botFire(bot, aim, dist, now) {
        const origin = new THREE.Vector3(bot.pos.x + Math.sin(bot.yaw) * 0.35, 1.45, bot.pos.z + Math.cos(bot.yaw) * 0.35);
        const target = new THREE.Vector3(aim.x, 1.15, aim.z);
        const dir = target.sub(origin).normalize();

        const spread = bot.tier.spread * Math.PI / 180;
        const yawErr = (Math.random() + Math.random() - 1) * spread;
        const pitchErr = (Math.random() + Math.random() - 1) * spread * 0.5;
        const c = Math.cos(yawErr), s = Math.sin(yawErr);
        const nx = dir.x * c - dir.z * s, nz = dir.x * s + dir.z * c;
        dir.set(nx, dir.y + pitchErr, nz).normalize();

        const dmg = bot.tier.dmg * (bot.fx.overdriveUntil > now ? 2 : 1);
        this.fireShot(bot, origin, dir, dmg, origin);
    }

    doFlee(bot, dt, now, speed) {
        if (!bot.hideSpot) this.pickHideSpot(bot, now);
        const s = bot.hideSpot;
        if (!s) { bot.state = 'hide'; bot.hideUntil = now + 3000; return 0; }
        const moved = this.moveToward(bot, s.x, s.z, speed, dt, 0.3);
        if (Math.hypot(s.x - bot.pos.x, s.z - bot.pos.z) <= 0.45) {
            bot.state = 'hide';
            bot.stateSince = now;
            bot.hideUntil = now + rand(2500, 6000);
        }
        return moved;
    }

    doHide(bot, dt, now) {
        // stand still and watch the direction the threat came from
        const from = bot.threat ? bot.threat.pos : (bot.heard ? bot.heard.pos : null);
        if (from) this.turnToward(bot, Math.atan2(from.x - bot.pos.x, from.z - bot.pos.z), 3, dt);
    }

    doInvestigate(bot, dt, now, speed) {
        const g = bot.goal;
        if (!g) { this.chooseActivity(bot, now); return 0; }
        const d = Math.hypot(g.x - bot.pos.x, g.z - bot.pos.z);
        if (d <= 0.9) {
            if (!bot.arrivedAt) bot.arrivedAt = now;
            bot.yaw += dt * 1.6;   // look around
            return 0;
        }
        return this.moveToward(bot, g.x, g.z, speed * 0.85, dt, 0.8);
    }

    // --- powers ---
    botPowers(bot, now) {
        if (!bot.hasPower || !bot.powers.length || this.inGrace()) return;
        if (this.getRivals(bot).length === 0) return;   // nobody left to use it on
        const th = bot.threat;
        const visible = !!(th && th.visible);
        const dist = th ? th.dist : 99;
        const hpf = bot.health / bot.maxHealth;
        const recentlyHit = now - bot.lastHitAt < 900;

        for (const p of bot.powers) {
            if (now < p.readyAt) continue;
            const def = p.def;
            let use = false;
            switch (def.castId) {
                case 'speedBoost':
                    use = (bot.state === 'flee') || (bot.state === 'engage' && visible && dist > 9.5) ||
                          (bot.state === 'hunt' && Math.random() < 0.002);
                    break;
                case 'stealth':
                    use = (bot.state === 'flee') || (bot.state === 'engage' && hpf < 0.5) ||
                          (bot.state === 'hunt' && Math.random() < 0.003);
                    break;
                case 'enemyScanner':
                    use = def.params.stun
                        ? ((bot.state === 'engage' && visible && dist < 11) || (bot.state === 'hunt' && Math.random() < 0.004))
                        : ((bot.state === 'hunt' && Math.random() < 0.005) || (bot.state === 'explore' && Math.random() < 0.0008));
                    break;
                case 'kineticShield':
                    use = (bot.state === 'engage' || bot.state === 'flee') && recentlyHit;
                    break;
                case 'decoySignal':
                    use = bot.state === 'flee' && (visible || recentlyHit);
                    break;
                case 'phaseShift':
                    use = (bot.state === 'flee' && (visible || recentlyHit) && dist < 7) ||
                          (bot.state === 'engage' && visible && dist > 11);
                    break;
            }
            if (!use) continue;
            p.readyAt = now + def.cooldownMs;
            this.getAbility().castPower(def.castId, bot, def.params);
            break;   // one power per decision tick
        }
    }

    // ------------------------------------------------------------------ HUD
    refreshScoreboard() {
        const total = this.notes.length || 3;
        const rows = [];
        const p = this.player;
        rows.push({
            name: 'YOU', you: true, alive: p.alive, stars: 0,
            solved: Array.from({ length: total }, (_, i) => p.solved.has(i)),
            power: p.hasPower ? 'power' : '', kills: p.kills
        });
        this.roster.forEach(b => rows.push({
            name: b.name, you: false, alive: b.alive, stars: b.tier.stars,
            solved: null,      // rivals' note count and powers are never shown
            power: '', kills: b.kills
        }));
        const alive = (p.alive ? 1 : 0) + this.bots.length;
        matchHUD.renderScoreboard(rows, alive, 1 + this.roster.length);
    }
}

export default EnemySystem;
