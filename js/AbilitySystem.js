import * as THREE from 'three';
import { gameState } from './GameState.js';
import { audioSystem } from './AudioSystem.js';
import { matchHUD } from './MatchHUD.js';
import { POWERS } from './LevelProgression.js';

export const ABILITY_DEFS = {
    arrays: {
        id: 'speedBoost',
        name: 'Speed Boost',
        description: 'Contiguous memory surge — increases movement speed by 80% for 6 seconds.',
        cooldownMs: 5000,
        keyLabel: 'F'
    },
    strings: {
        id: 'stealth',
        name: 'Stealth Cloak',
        description: 'Pattern obfuscation — rivals cannot see you beyond 2m for 5 seconds.',
        cooldownMs: 8000,
        keyLabel: 'F'
    },
    searching: {
        id: 'enemyScanner',
        name: 'Enemy Scanner',
        description: 'Binary search pulse — reveals every rival for 4s and paralyzes the nearest one.',
        cooldownMs: 6000,
        keyLabel: 'F'
    },
    sorting: {
        id: 'damageBoost',
        name: 'Priority Overdrive',
        description: 'Sorts threat priority — double weapon damage for 6s and a burst on the nearest rival.',
        cooldownMs: 7000,
        keyLabel: 'F'
    },
    stack_queue: {
        id: 'kineticShield',
        name: 'Kinetic Shield',
        description: 'LIFO/FIFO barrier — blocks all incoming damage for 4 seconds.',
        cooldownMs: 9000,
        keyLabel: 'F'
    },
    recursion: {
        id: 'decoySignal',
        name: 'Decoy Clone',
        description: 'Recursive projection — a holographic clone that rivals chase and shoot at.',
        cooldownMs: 8000,
        keyLabel: 'F'
    },
    graphs: {
        id: 'phaseShift',
        name: 'Phase Shift',
        description: 'Graph node warp — instantly teleports you 3.5 meters forward.',
        cooldownMs: 4000,
        keyLabel: 'F'
    }
};

// Per-combatant (player or bot) active-effect timers.
export function createFx() {
    return {
        speedUntil: 0,
        speedMult: 1.8,
        stealthUntil: 0,
        shieldUntil: 0,
        overdriveUntil: 0,
        stunUntil: 0,
        revealUntil: 0,
        revealedBy: null,
        decoy: null
    };
}

class AbilitySystem {
    constructor(camera, enemySystem) {
        this.camera = camera;
        this.enemySystem = enemySystem;
        this.fx = createFx();   // the player's own effect timers
        this.selected = null;   // key of the power F will use (level-granted powers, see LevelProgression.js)
    }

    reset() {
        this.fx = createFx();
        this.selected = null;
    }

    getDefForTopic(topic) {
        return ABILITY_DEFS[topic] || ABILITY_DEFS.arrays;
    }

    unlockForTopic(topic) {
        const def = this.getDefForTopic(topic);
        if (!def) return null;
        gameState.unlockAbility(def.id, { name: def.name, cooldownMs: def.cooldownMs });
        return def;
    }

    // Second note solved → shorter cooldown on the player's power.
    overchargeForTopic(topic) {
        const def = this.getDefForTopic(topic);
        const ability = gameState.abilities[def.id];
        if (!ability || ability.overcharged) return false;
        ability.overcharged = true;
        ability.cooldownMs = Math.round(def.cooldownMs * 0.6);
        return true;
    }

    isShieldActive() { return performance.now() < this.fx.shieldUntil; }
    isSpeedBoostActive() { return performance.now() < this.fx.speedUntil; }
    isStealthActive() { return performance.now() < this.fx.stealthUntil; }
    isOverdriveActive() { return performance.now() < this.fx.overdriveUntil; }
    isStunned() { return performance.now() < this.fx.stunUntil; }

    // Powers the player owns this level, in the order they were earned.
    ownedKeys() {
        return Object.keys(gameState.abilities).filter(k => POWERS[k] && gameState.abilities[k].unlocked);
    }

    // A note reward: the power is usable immediately and auto-selected.
    grantPower(key) {
        const def = POWERS[key];
        if (!def) return null;
        gameState.unlockAbility(key, { name: def.name, cooldownMs: def.cooldownMs });
        this.selected = key;
        return def;
    }

    selectSlot(i) {
        const keys = this.ownedKeys();
        if (i < 0 || i >= keys.length) return false;
        this.selected = keys[i];
        return true;
    }

    getActiveDef() {
        const keys = this.ownedKeys();
        if (!keys.length) return null;
        if (!this.selected || !keys.includes(this.selected)) this.selected = keys[keys.length - 1];
        return { id: this.selected, ...POWERS[this.selected] };
    }

    getCooldownRemaining() {
        const def = this.getActiveDef();
        if (!def) return 0;
        const ability = gameState.abilities[def.id];
        if (!ability) return 0;
        return Math.max(0, ability.cooldownUntil - performance.now());
    }

    getEffectiveCooldownMs() {
        const def = this.getActiveDef();
        const ability = def ? gameState.abilities[def.id] : null;
        return (ability && ability.cooldownMs) || (def ? def.cooldownMs : 1);
    }

    // Player presses F
    activate() {
        const es = this.enemySystem;
        if (!es.matchActive || es.frozen || !es.player.alive) return false;
        const def = this.getActiveDef();
        if (!def) {
            matchHUD.toast(es.player.hasPower ? 'NO POWER YET — decode the next note' : 'NO POWER YET — decode a note first', 1600);
            return false;
        }
        const ability = gameState.abilities[def.id];
        const now = performance.now();
        if (now < ability.cooldownUntil || now < this.fx.stunUntil) return false;

        ability.cooldownUntil = now + (ability.cooldownMs || def.cooldownMs);
        this.castPower(def.castId, es.player, def.params);
        document.dispatchEvent(new CustomEvent('abilityActivated', { detail: { abilityId: def.id } }));
        return true;
    }

    // Shared by the player and every bot. `caster` is a combatant: { id, isPlayer, fx, getPos(), getFacing() }
    castPower(defId, caster, params = {}) {
        const es = this.enemySystem;
        const now = performance.now();
        const fx = caster.fx;
        if (caster.isPlayer) audioSystem.playBeep(900, 'sine', 0.15);

        switch (defId) {
            case 'speedBoost':
                fx.speedUntil = now + (params.ms || 6000);
                fx.speedMult = params.mult || 1.8;
                es.pulse(caster, 0xffd23f);
                break;

            case 'stealth':
                fx.stealthUntil = now + (params.ms || 5000);
                es.pulse(caster, 0xaa88ff);
                break;

            case 'enemyScanner': {
                const stun = params.stun !== false;     // "Enemy Detection" tiers only reveal; "Threat Radar" also paralyzes
                const rivals = es.getRivals(caster);
                let nearest = null, nd = Infinity;
                rivals.forEach(r => {
                    r.fx.revealUntil = now + (params.ms || 4000);
                    r.fx.revealedBy = caster.id;
                    const d = es.dist2D(caster, r);
                    if (d < nd && d < 14) { nd = d; nearest = r; }
                });
                if (stun && nearest) {
                    nearest.fx.stunUntil = now + 2500;
                    es.damage(nearest, 15, caster);
                    if (nearest.isPlayer) matchHUD.toast('⚠ SCANNER LOCK — YOU ARE PARALYZED', 2200);
                }
                es.pulse(caster, 0x33ccff, 6);
                break;
            }

            case 'damageBoost': {
                fx.overdriveUntil = now + 6000;
                const rivals = es.getRivals(caster);
                let nearest = null, nd = Infinity;
                rivals.forEach(r => {
                    const d = es.dist2D(caster, r);
                    if (d < nd && d < 6) { nd = d; nearest = r; }
                });
                if (nearest) es.damage(nearest, 25, caster);
                es.pulse(caster, 0xff6a2b);
                break;
            }

            case 'kineticShield':
                fx.shieldUntil = now + (params.ms || 4000);
                es.pulse(caster, 0x66ccff);
                break;

            case 'decoySignal':
                es.spawnDecoy(caster, params.ms || 5000);
                es.pulse(caster, 0x33ffcc);
                break;

            case 'phaseShift': {
                const f = caster.getFacing();
                const p = caster.getPos();
                es.pulse(caster, 0xffffff);
                p.x += f.x * (params.dist || 3.5);
                p.z += f.z * (params.dist || 3.5);
                es.arena.resolve(p, 0.38);
                es.pulse(caster, 0xffffff);
                break;
            }
        }
        es.noteCast(caster);
    }
}

export default AbilitySystem;
