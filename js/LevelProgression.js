// LevelProgression.js — level-based progression for the DSA + power system.
// Pure data + helpers (no DOM, no THREE). Used by Level1 (note count / DSA difficulty),
// EnemySystem (bot scaling + rewards, same table for the player AND bots) and AbilitySystem.
//
// There are no rounds or waves: a level is one continuous match. Solving your Nth note in a level
// hands you the Nth reward of that level immediately, and it lasts until the level ends.

export const MAX_NOTES = 5;

// Attack = the blaster that unlocks with the first note. Hits are lethal (existing one-hit-kill rule);
// higher tiers shoot faster / farther and, from tier 3, punch through Kinetic-type shields.
export const ATTACK_TIERS = {
    1: { tier: 1, name: 'Blaster',           fireMs: 350, range: 26, pierce: false, desc: 'One hit kills.' },
    2: { tier: 2, name: 'Rapid Blaster',     fireMs: 240, range: 32, pierce: false, desc: 'One hit kills — faster fire, longer range.' },
    3: { tier: 3, name: 'Piercing Blaster',  fireMs: 200, range: 36, pierce: true,  desc: 'Shots break through shields.' },
    4: { tier: 4, name: 'Piercing Repeater', fireMs: 170, range: 40, pierce: true,  desc: 'Faster piercing shots.' },
    5: { tier: 5, name: 'Overload Cannon',   fireMs: 140, range: 44, pierce: true,  desc: 'Rapid piercing shots.' }
};

// Active powers (use with F). castId maps to a case in AbilitySystem.castPower; params tune it.
export const POWERS = {
    shield1:  { key: 'shield1',  castId: 'kineticShield', name: 'Kinetic Shield',   cooldownMs: 9000, params: { ms: 4000 },                 desc: 'Blocks all damage for 4s.' },
    shield2:  { key: 'shield2',  castId: 'kineticShield', name: 'Aegis Shield',     cooldownMs: 8000, params: { ms: 6000 },                 desc: 'Blocks all damage for 6s.' },
    shield3:  { key: 'shield3',  castId: 'kineticShield', name: 'Bulwark Shield',   cooldownMs: 7000, params: { ms: 8000 },                 desc: 'Blocks all damage for 8s.' },
    speed1:   { key: 'speed1',   castId: 'speedBoost',    name: 'Speed Boost',      cooldownMs: 5000, params: { ms: 6000, mult: 1.8 },      desc: '+80% movement for 6s.' },
    speed2:   { key: 'speed2',   castId: 'speedBoost',    name: 'Overdrive Sprint', cooldownMs: 5000, params: { ms: 7000, mult: 2.2 },      desc: '+120% movement for 7s.' },
    detect1:  { key: 'detect1',  castId: 'enemyScanner',  name: 'Enemy Detection',  cooldownMs: 8000, params: { ms: 6000, stun: false },    desc: 'Reveals every rival through walls for 6s.' },
    detect2:  { key: 'detect2',  castId: 'enemyScanner',  name: 'Threat Radar',     cooldownMs: 7000, params: { ms: 8000, stun: true },     desc: 'Reveals every rival for 8s and paralyzes the nearest.' },
    phase1:   { key: 'phase1',   castId: 'phaseShift',    name: 'Phase Shift',      cooldownMs: 5000, params: { dist: 4 },                  desc: 'Teleport 4m forward.' },
    decoy1:   { key: 'decoy1',   castId: 'decoySignal',   name: 'Decoy Clone',      cooldownMs: 8000, params: { ms: 6000 },                 desc: 'A hologram rivals chase and shoot.' },
    stealth1: { key: 'stealth1', castId: 'stealth',       name: 'Stealth Cloak',    cooldownMs: 9000, params: { ms: 5000 },                 desc: 'Rivals lose sight of you beyond 2m for 5s.' }
};

const A = (tier) => ({ type: 'attack', tier });
const P = (key) => ({ type: 'power', key });

// Reward for the Nth note solved in a level (index 0 = first note solved).
const LEVEL_REWARDS = {
    1: [A(1), P('shield1'), P('speed1')],                              // basic combat powers
    2: [A(2), P('shield2'), P('detect1'), P('speed2')],                // stronger attack, better shield, enemy detection
    3: [A(3), P('shield3'), P('detect2'), P('phase1')],
    4: [A(4), P('shield3'), P('speed2'), P('decoy1'), P('stealth1')],
    5: [A(5), P('shield3'), P('phase1'), P('detect2'), P('decoy1')]
};

const DIFFS = ['easy', 'medium', 'hard'];

export function getLevelConfig(level) {
    const L = Math.max(1, Math.floor(level || 1));
    const rewards = LEVEL_REWARDS[Math.min(L, 5)];

    // Enemy skill factor: 1.0 at level 1, then +14% per level (capped).
    const skill = Math.min(2.2, 1 + 0.14 * (L - 1));
    return {
        level: L,
        rewards,
        noteCount: rewards.length,
        botCount: Math.min(5, 3 + Math.floor(L / 2)),     // 3,4,4,5,5…
        skill,
        // At level 3+ rookies are promoted to veterans; from level 5 everyone fights as elite.
        minTier: L >= 5 ? 'elite' : (L >= 3 ? 'veteran' : 'rookie'),
        speedBonus: Math.min(0.9, 0.05 * (L - 1)),         // extra bot m/s on top of the tier speed
        // Atmosphere: the room gets darker and redder with every level.
        mainLightColor: [0x00ff41, 0xffd23f, 0xff8a2b, 0xff4a2b, 0xd01030][Math.min(L, 5) - 1],
        hemiIntensity: Math.max(1.0, 2.1 - 0.22 * (L - 1)),
        title: `LEVEL ${L}`
    };
}

// DSA difficulty rises one step per level above the player's chosen difficulty (capped at hard).
export function effectiveDifficulty(base, level) {
    const i = Math.max(0, DIFFS.indexOf(base));
    return DIFFS[Math.min(2, i + Math.max(0, (level || 1) - 1))];
}

const TIER_ORDER = ['rookie', 'veteran', 'elite'];
export function promoteTier(key, minTier) {
    return TIER_ORDER[Math.max(TIER_ORDER.indexOf(key), TIER_ORDER.indexOf(minTier))];
}

// Same level data → harder bot stats (faster solving, fewer failures, quicker reactions, tighter aim).
export function scaleTier(base, cfg) {
    const s = cfg.skill;
    return {
        ...base,
        solve: [base.solve[0] / s, base.solve[1] / s],
        fail: base.fail / s,
        reaction: Math.max(0.12, base.reaction / s),
        spread: Math.max(1.2, base.spread / s),
        fireMs: Math.max(260, base.fireMs / s),
        speed: base.speed + cfg.speedBonus
    };
}

// Topics used for questions once the difficulty is already capped at "hard" (level 3+): the player's
// own topic first, then the rest, so deeper levels keep getting broader as well as harder.
export const TOPIC_ORDER = ['arrays', 'strings', 'searching', 'sorting', 'stack_queue', 'recursion', 'graphs'];
export function questionTopicFor(selected, noteIndex, level, difficultyIsCapped) {
    if (!difficultyIsCapped || level < 3 || noteIndex === 0) return selected;
    const seq = [selected, ...TOPIC_ORDER.filter(t => t !== selected)];
    return seq[(noteIndex * (level - 2)) % seq.length];
}
