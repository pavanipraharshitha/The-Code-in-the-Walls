// HumanModel.js — procedural human-looking player model (no external assets).
// Faces local +Z. Feet at y = 0, head top at about 1.78 m.

import * as THREE from 'three';

const SKIN = [0xf1c9a5, 0xd9a47c, 0xa86f4b, 0x7a4b2e, 0xffdcb8];
const HAIR = [0x1b1b1b, 0x3b2616, 0x6b4423, 0xb08d57, 0x8a2b1f, 0x222c4a];
const SHIRT = [0xc0392b, 0x2e86de, 0x27ae60, 0xf39c12, 0x8e44ad, 0x16a085, 0xe84393, 0x34495e];
const PANTS = [0x1f2933, 0x2d3a4a, 0x3b3b3b, 0x4a3b2a];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function createHuman(opts = {}) {
    const mats = [];
    const mat = (color) => {
        const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 });
        mats.push(m);
        return m;
    };

    const skinMat = mat(opts.skin ?? pick(SKIN));
    const hairMat = mat(opts.hair ?? pick(HAIR));
    const shirtMat = mat(opts.shirt ?? pick(SHIRT));
    const pantsMat = mat(opts.pants ?? pick(PANTS));
    const shoeMat = mat(0x15181d);
    const gunMat = mat(0x20242b);
    const eyeMat = mat(0x0a0a0a);

    const root = new THREE.Group();

    // Upper body pivots at the hips so it can lean when reading / flinching.
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.8, 0);
    root.add(torsoPivot);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), shirtMat);
    torso.position.y = 0.31;
    torsoPivot.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), skinMat);
    head.position.y = 0.82;
    torsoPivot.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hair.position.set(0, 0.835, -0.01);
    torsoPivot.add(hair);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 8), skinMat);
    neck.position.y = 0.67;
    torsoPivot.add(neck);

    [-0.055, 0.055].forEach(x => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), eyeMat);
        eye.position.set(x, 0.835, 0.135);
        torsoPivot.add(eye);
    });

    const makeArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.3, 0.58, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.11), shirtMat);
        arm.position.y = -0.27;
        pivot.add(arm);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
        hand.position.y = -0.58;
        pivot.add(hand);
        torsoPivot.add(pivot);
        return pivot;
    };
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // Sidearm held in the right hand; points along the arm so raising the arm aims it.
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.09), gunMat);
    gun.position.set(0, -0.68, 0.0);
    armR.add(gun);

    const makeLeg = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.12, 0.8, 0);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.8, 0.17), pantsMat);
        leg.position.y = -0.4;
        pivot.add(leg);
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.27), shoeMat);
        shoe.position.set(0, -0.78, 0.045);
        pivot.add(shoe);
        root.add(pivot);
        return pivot;
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    // Scanner "reveal" outline: drawn on top of everything so it shows through cover.
    const revealMat = new THREE.MeshBasicMaterial({
        color: 0x33ccff, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide
    });
    const reveal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.9, 14, 1, true), revealMat);
    reveal.position.y = 0.95;
    reveal.renderOrder = 999;
    reveal.visible = false;
    root.add(reveal);

    return {
        root, torsoPivot, torso, head, armL, armR, legL, legR, gun, reveal, mats, shirtMat,
        anim: { phase: 0, t: Math.random() * 10, aim: 0, work: 0, flinch: 0, hit: 0, ghost: 1 }
    };
}

function lerp(a, b, t) { return a + (b - a) * t; }

// s: { move: 0..1.5, aim: bool, work: bool, ghost: 0..1 }
export function animateHuman(h, dt, s) {
    const a = h.anim;
    a.t += dt;
    const k = Math.min(1, s.move);
    if (k > 0.04) a.phase += dt * (6 + s.move * 4);

    const swing = Math.sin(a.phase) * 0.75 * k;
    h.legL.rotation.x = swing;
    h.legR.rotation.x = -swing;

    const blend = Math.min(1, dt * 10);
    a.aim += ((s.aim ? 1 : 0) - a.aim) * blend;
    a.work += ((s.work ? 1 : 0) - a.work) * blend;

    h.armL.rotation.x = -swing * 0.9;
    h.armR.rotation.x = swing * 0.9;
    h.armL.rotation.z = 0.05;
    h.armR.rotation.z = -0.05;

    // Aiming: right arm straight out, left arm braced.
    h.armR.rotation.x = lerp(h.armR.rotation.x, -1.5, a.aim);
    h.armL.rotation.x = lerp(h.armL.rotation.x, -1.15, a.aim * 0.75);
    h.armL.rotation.z = lerp(h.armL.rotation.z, 0.25, a.aim);

    // Reading / typing: both hands held out in front, slight fidget.
    const fidget = Math.sin(a.t * 9) * 0.06;
    h.armL.rotation.x = lerp(h.armL.rotation.x, -1.0 + fidget, a.work);
    h.armR.rotation.x = lerp(h.armR.rotation.x, -1.0 - fidget, a.work);

    a.flinch = Math.max(0, a.flinch - dt * 4);
    h.torsoPivot.rotation.x = a.work * 0.2 + k * 0.07 - a.flinch * 0.4;
    h.head.rotation.x = a.work * 0.35;
    h.torsoPivot.position.y = 0.8 + Math.abs(Math.sin(a.phase)) * 0.035 * k;
    h.torso.scale.y = 1 + Math.sin(a.t * 2) * 0.012;

    // Hit flash on the shirt
    a.hit = Math.max(0, a.hit - dt * 5);
    h.shirtMat.emissive.setRGB(a.hit * 0.9, a.hit * 0.05, a.hit * 0.05);

    // Stealth cloak → see-through
    if (a.ghost !== s.ghost) {
        a.ghost = s.ghost;
        h.mats.forEach(m => { m.transparent = s.ghost < 1; m.opacity = s.ghost; });
    }
}

export function flinch(h) {
    h.anim.flinch = 1;
    h.anim.hit = 1;
}

// Turn a human into a translucent hologram (decoy clone).
export function ghostify(h, color = 0x33ccff) {
    h.mats.forEach(m => {
        m.color.setHex(color);
        m.emissive.setHex(color);
        m.emissiveIntensity = 0.7;
        m.transparent = true;
        m.opacity = 0.5;
    });
    h.anim.ghost = 0.5;
    h.ghosted = true;
}

export function createNameTag(name) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.1, 0.275, 1);
    sprite.position.y = 2.1;
    sprite.userData = { canvas, texture, name, last: '' };
    updateNameTag(sprite, name, 1);
    return sprite;
}

export function updateNameTag(sprite, name, hpFrac) {
    const key = name + ':' + Math.round(hpFrac * 50);
    if (sprite.userData.last === key) return;
    sprite.userData.last = key;
    const ctx = sprite.userData.canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 256, 64);
    ctx.font = 'bold 28px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(28, 6, 200, 34);
    ctx.fillStyle = '#e8f2ff';
    ctx.fillText(name, 128, 33);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(28, 46, 200, 10);
    ctx.fillStyle = hpFrac > 0.5 ? '#35e06a' : hpFrac > 0.25 ? '#f0b429' : '#ff4040';
    ctx.fillRect(30, 48, 196 * Math.max(0, hpFrac), 6);
    sprite.userData.texture.needsUpdate = true;
}

// First-person blaster, parented to the camera.
export function createViewModel() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b3340, metalness: 0.7, roughness: 0.35 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0x00ff41, emissive: 0x00ff41, emissiveIntensity: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.42), bodyMat);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), bodyMat);
    barrel.position.set(0, 0.02, -0.3);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.015, 0.2), glowMat);
    strip.position.set(0, 0.07, -0.03);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.09), bodyMat);
    grip.position.set(0, -0.12, 0.1);
    grip.rotation.x = 0.25;
    g.add(body, barrel, strip, grip);
    g.position.set(0.24, -0.22, -0.5);
    g.userData.rest = g.position.clone();
    return g;
}

export function disposeObject(root) {
    root.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
            if (obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
        }
    });
    if (root.parent) root.parent.remove(root);
}
