import * as THREE from 'three';
import { gameState } from '../GameState.js';
import { audioSystem } from '../AudioSystem.js';
import { getChallenge, getUniqueChallenge } from '../ChallengeBank.js';
import { getLevelConfig, effectiveDifficulty, questionTopicFor } from '../LevelProgression.js';
import { pickSheetQuestion, NO_MATCH_MESSAGE } from '../CustomSheet.js';
import { matchHUD } from '../MatchHUD.js';

class Level1 {
    constructor(engine, interaction, terminal, abilitySystem, enemySystem, multiplayerSync) {
        this.engine = engine;
        this.interaction = interaction;
        this.terminal = terminal;
        this.abilitySystem = abilitySystem;
        this.enemySystem = enemySystem;
        this.multiplayerSync = multiplayerSync;
        this.scene = engine.scene;
        this.objects = [];
        this.serverLeds = [];
        this.flickerTimer = 0;
        this.doorSoundPlayed = false;
        this.finaleTriggered = false;
        this.notes = [];
        this.levelNumber = gameState.level || 1;
        this.levelCfg = getLevelConfig(this.levelNumber);
        // Room is 26 m x 26 m (it used to be 10 m x 10 m)
        this.HALF = 13;
        this.doorCx = 9.0;
    }

    async init() {
        this.scene.fog = null;

        this.setupLights();
        this.setupRoom();
        this.setupServerRacks();
        this.setupCover();
        this.setupExtraNotes();
        this.setupNotesAndMatch();
        this.applyLevelAtmosphere();

        // One objective per note solved, then "eliminate", then "last one standing".
        const n = this.levelCfg.noteCount;
        const objectives = [{ title: `LEVEL ${this.levelNumber} — Find a Physical Note & solve it before the rivals do`, hint: 'Every note you decode gives you a new power immediately. Rivals are searching too.' }];
        for (let k = 1; k < n; k++) {
            objectives.push({ title: `Power online — decode note ${k + 1} of ${n}`, hint: 'F = use power, 1-5 = switch power, left-click = shoot. Rivals with powers will hunt you: fight, run or hide.' });
        }
        objectives.push({ title: 'Eliminate or outlast every rival', hint: `All ${n} notes decoded. Last one standing clears the level — rivals cannot see you through cover.` });
        objectives.push({ title: 'Last One Standing!', hint: 'All rivals eliminated and all notes decoded.' });
        gameState.configureObjectives(objectives);
    }

    addObject(obj) {
        this.scene.add(obj);
        this.objects.push(obj);
    }

    setupLights() {
        const H = this.HALF;
        const hemiLight = new THREE.HemisphereLight(0xddf0ff, 0x445566, 2.1);
        this.hemiLight = hemiLight;
        this.addObject(hemiLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(6, 12, 6);
        this.addObject(dirLight);

        // Ceiling lights spread over the bigger room
        [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]].forEach(([x, z]) => {
            const l = new THREE.PointLight(0xffffff, 3.2, 26);
            l.position.set(x, 3.7, z);
            this.addObject(l);
        });

        this.mainLight = new THREE.PointLight(0x00ff41, 2.0, 18);
        this.mainLight.position.set(0, 3.5, 0);
        this.addObject(this.mainLight);

        this.doorLedLight = new THREE.PointLight(0xff0000, 1.2, 6.0);
        this.doorLedLight.position.set(this.doorCx, 3.25, -H + 0.3);
        this.addObject(this.doorLedLight);

        this.exitCorridorLight = new THREE.PointLight(0xaeeaff, 0, 8.0);
        this.exitCorridorLight.position.set(this.doorCx, 2.2, -H - 1.5);
        this.addObject(this.exitCorridorLight);
    }

    setupRoom() {
        const H = this.HALF, W = H * 2, cx = this.doorCx;
        const floorGeo = new THREE.PlaneGeometry(W, W);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x3a4254, roughness: 0.3, metalness: 0.2 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.addObject(floor);

        // faint floor grid so movement is easy to read in the larger room
        const grid = new THREE.GridHelper(W, W / 2, 0x4f5b73, 0x434d62);
        grid.position.y = 0.01;
        this.addObject(grid);

        const ceilGeo = new THREE.PlaneGeometry(W, W);
        const ceilMat = new THREE.MeshStandardMaterial({ color: 0x252e3c, roughness: 0.7 });
        const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
        ceiling.position.y = 4;
        ceiling.rotation.x = Math.PI / 2;
        this.addObject(ceiling);

        const wallMat = new THREE.MeshStandardMaterial({ color: 0x2d3646, roughness: 0.6, metalness: 0.2 });

        const southWall = new THREE.Mesh(new THREE.BoxGeometry(W, 4, 0.1), wallMat);
        southWall.position.set(0, 2, H);
        this.addObject(southWall);

        const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4, W), wallMat);
        westWall.position.set(-H, 2, 0);
        this.addObject(westWall);

        const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4, W), wallMat);
        eastWall.position.set(H, 2, 0);
        this.addObject(eastWall);

        // North wall with the exit door gap (door is 2.1 m wide, centred on x = cx)
        const gapL = cx - 1.15, gapR = cx + 1.15;
        const northLeftW = gapL - (-H);
        const northLeft = new THREE.Mesh(new THREE.BoxGeometry(northLeftW, 4, 0.1), wallMat);
        northLeft.position.set(-H + northLeftW / 2, 2, -H);
        this.addObject(northLeft);

        const northRightW = H - gapR;
        const northRight = new THREE.Mesh(new THREE.BoxGeometry(northRightW, 4, 0.1), wallMat);
        northRight.position.set(gapR + northRightW / 2, 2, -H);
        this.addObject(northRight);

        const frameTop = new THREE.Mesh(new THREE.BoxGeometry(gapR - gapL, 1, 0.1), wallMat);
        frameTop.position.set(cx, 3.5, -H);
        this.addObject(frameTop);

        const trimMat = new THREE.MeshStandardMaterial({ color: 0x5e6c84, metalness: 0.8, roughness: 0.2 });
        const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3, 0.2), trimMat);
        leftPost.position.set(gapL, 1.5, -H + 0.05);
        this.addObject(leftPost);

        const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3, 0.2), trimMat);
        rightPost.position.set(gapR, 1.5, -H + 0.05);
        this.addObject(rightPost);

        const doorMat = new THREE.MeshStandardMaterial({ color: 0x3e4858, metalness: 0.85, roughness: 0.25 });
        this.doorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3, 0.08), doorMat);
        this.doorMesh.position.set(cx, 1.5, -H + 0.08);
        this.addObject(this.doorMesh);
        this.doorOpenX = cx - 1.95;

        this.indicatorMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 1.0 });
        this.indicatorMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), this.indicatorMat);
        this.indicatorMesh.position.set(cx, 3.25, -H + 0.18);
        this.addObject(this.indicatorMesh);

        // DESK SETUP (north-west corner)
        const dx = -8, dz = -11.5;
        const deskMat = new THREE.MeshStandardMaterial({ color: 0x3d4656, roughness: 0.4, metalness: 0.4 });
        const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.3), deskMat);
        desk.position.set(dx, 0.8, dz);
        this.addObject(desk);

        const legMat = new THREE.MeshStandardMaterial({ color: 0x242a36, metalness: 0.8 });
        [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]].forEach(([ox, oz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), legMat);
            leg.position.set(dx + ox, 0.4, dz + oz);
            this.addObject(leg);
        });

        // PHYSICAL NOTE 01 (Paper document on desk)
        const note1Geo = new THREE.PlaneGeometry(0.35, 0.45);
        const note1Mat = new THREE.MeshStandardMaterial({
            color: 0xffffff, emissive: 0x00ff41, emissiveIntensity: 0.35, side: THREE.DoubleSide
        });
        this.note1Mesh = new THREE.Mesh(note1Geo, note1Mat);
        this.note1Mesh.position.set(dx - 0.5, 0.87, dz + 0.2);
        this.note1Mesh.rotation.x = -Math.PI / 2;
        this.note1Mesh.rotation.z = 0.2;
        this.addObject(this.note1Mesh);

        this.interaction.addInteractable(this.note1Mesh, () => {
            this.openNoteChallenge(0);
        }, "READ PHYSICAL NOTE 01");
    }

    setupServerRacks() {
        const rx = -11.95;
        const rackPositions = [5.8, 8.8];
        rackPositions.forEach((zPos) => {
            const rackBody = new THREE.Mesh(
                new THREE.BoxGeometry(1.2, 3.4, 0.8),
                new THREE.MeshStandardMaterial({ color: 0x4b566a, metalness: 0.3, roughness: 0.45 })
            );
            rackBody.position.set(rx, 1.7, zPos);
            this.addObject(rackBody);

            for (let yPos = 0.35; yPos <= 3.1; yPos += 0.38) {
                for (let xOffset of [-0.42, -0.34, 0.34, 0.42]) {
                    const ledMat = new THREE.MeshStandardMaterial({
                        color: 0x00ff41, emissive: 0x00ff41, emissiveIntensity: Math.random() * 0.9 + 0.1
                    });
                    const led = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.02), ledMat);
                    led.position.set(rx + xOffset, yPos, zPos + 0.37);
                    this.addObject(led);
                    this.serverLeds.push(ledMat);
                }
            }
        });

        // PHYSICAL NOTE 02 (Damaged document attached to server wall)
        const note2Geo = new THREE.PlaneGeometry(0.4, 0.5);
        this.note2Mat = new THREE.MeshStandardMaterial({
            color: 0xffffff, emissive: 0x00a2ff, emissiveIntensity: 0.35, side: THREE.DoubleSide
        });
        this.note2Mesh = new THREE.Mesh(note2Geo, this.note2Mat);
        this.note2Mesh.position.set(rx + 0.03, 2.0, 9.21);
        this.note2Mesh.rotation.y = Math.PI / 2;
        this.addObject(this.note2Mesh);

        this.interaction.addInteractable(this.note2Mesh, () => {
            this.openNoteChallenge(1);
        }, "READ PHYSICAL NOTE 02");
    }


    // Notes 3-5 (only as many as this level needs). Notes 1 and 2 are the original desk / rack notes.
    setupExtraNotes() {
        const defs = [
            { x: 12.93, y: 1.7, z: -1.5, ry: Math.PI / 2, color: 0xffb000, stand: [11.7, -1.5] },   // east wall
            { x: 2.0,  y: 1.7, z: 12.93, ry: 0,           color: 0xff4fa3, stand: [2.0, 12.0] },    // south wall
            { x: -3.0, y: 1.7, z: -12.93, ry: 0,          color: 0xb06bff, stand: [-3.0, -12.0] }   // north wall
        ];
        this.extraNotes = [];
        for (let i = 0; i < Math.max(0, this.levelCfg.noteCount - 2); i++) {
            const d = defs[i];
            const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: d.color, emissiveIntensity: 0.4, side: THREE.DoubleSide });
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), mat);
            mesh.position.set(d.x, d.y, d.z);
            mesh.rotation.y = d.ry;
            this.addObject(mesh);
            const idx = i + 2;
            this.interaction.addInteractable(mesh, () => this.openNoteChallenge(idx), `READ PHYSICAL NOTE 0${idx + 1}`);
            this.extraNotes.push({ mesh, d });
        }
    }

    // Each level is darker and redder than the last.
    applyLevelAtmosphere() {
        const cfg = this.levelCfg;
        if (this.hemiLight) this.hemiLight.intensity = cfg.hemiIntensity;
        if (this.mainLight) this.mainLight.color.setHex(cfg.mainLightColor);
    }

    // Solid desk / server racks plus cover cabinets so players can break line of sight.
    setupCover() {
        const arena = this.engine.arena;
        const H = this.HALF;
        arena.reset();
        arena.bounds = { minX: -H + 0.8, maxX: H - 0.8, minZ: -H + 0.8, maxZ: H - 0.8 };
        arena.addBox(-8, -11.5, 2.6, 1.3, 'desk');
        arena.addBox(-11.95, 5.8, 1.2, 0.8, 'rack');
        arena.addBox(-11.95, 8.8, 1.2, 0.8, 'rack');

        const cabinets = [
            [-6, -5, 1.2, 1.2], [-1, -8, 1.0, 2.0], [4, -9.5, 1.4, 0.9], [8.5, -6, 1.0, 1.0],
            [-9, -1, 1.0, 1.6], [-4, 0, 1.4, 1.0], [0.5, -2.5, 1.0, 1.0], [5, -3, 1.6, 0.9],
            [10, 1.5, 1.0, 1.6], [-7, 5, 1.1, 1.1], [-2.5, 5.5, 1.5, 0.9], [2.5, 3, 1.0, 1.0],
            [7, 6, 1.2, 1.2], [-5, 10, 1.6, 0.9], [1, 10, 1.0, 1.4], [5.5, 10.8, 1.3, 0.9],
            [0, 0.5, 1.4, 1.4]
        ];
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x66738a, metalness: 0.2, roughness: 0.55 });
        cabinets.forEach(([cx, cz, w, d]) => {
            arena.addBox(cx, cz, w, d, 'cover');
            const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.0, d), bodyMat);
            body.position.set(cx, 1.0, cz);
            this.addObject(body);
            for (let i = 0; i < 5; i++) {
                const ledMat = new THREE.MeshStandardMaterial({
                    color: 0x00ff41, emissive: 0x00ff41, emissiveIntensity: Math.random() * 0.9 + 0.1
                });
                const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), ledMat);
                led.position.set(cx - w / 2 + 0.2 + i * (w - 0.4) / 4, 1.2 + (i % 2) * 0.3, cz + d / 2 + 0.011);
                this.addObject(led);
                this.serverLeds.push(ledMat);
            }
        });
        arena.build();
    }

    // Register the two notes with the match, then drop the player and the AI players in.
    setupNotesAndMatch() {
        this.notes = [
            {
                index: 0, mesh: this.note1Mesh,
                pos: new THREE.Vector3(-8.5, 0.87, -11.3),
                stand: new THREE.Vector3(-8.5, 0, -10.35),
                look: { x: -8.5, z: -10.35 },
                solvedBy: new Set(), firstSolver: null, solvers: new Set()
            },
            {
                index: 1, mesh: this.note2Mesh,
                pos: new THREE.Vector3(-11.92, 2.0, 9.21),
                stand: new THREE.Vector3(-10.7, 0, 9.2),
                look: { x: -10.7, z: 9.2 },
                solvedBy: new Set(), firstSolver: null, solvers: new Set()
            }
        ];
        (this.extraNotes || []).forEach(({ mesh, d }, i) => {
            this.notes.push({
                index: i + 2, mesh,
                pos: new THREE.Vector3(d.x, d.y, d.z),
                stand: new THREE.Vector3(d.stand[0], 0, d.stand[1]),
                look: { x: d.stand[0], z: d.stand[1] },
                solvedBy: new Set(), firstSolver: null, solvers: new Set()
            });
        });

        this.enemySystem.beginMatch({
            notes: this.notes,
            spawns: [{ x: -11, z: -1 }, { x: 11, z: -10 }, { x: -1, z: 11.2 }, { x: -9.5, z: 11.5 }, { x: 6.5, z: -11.5 }],
            playerTopic: gameState.selectedTopic,
            level: this.levelNumber
        });
    }

    openNoteChallenge(cycleIndex) {
        const es = this.enemySystem;
        const note = this.notes[cycleIndex];
        if (!note || !es.matchActive || !es.player.alive) return;

        if (note.solvedBy.has('player')) {
            matchHUD.toast(`NOTE 0${cycleIndex + 1} ALREADY DECODED`, 1800);
            return;
        }
        // Notes are never locked: rivals can decode the same note at the same time — it's a race.
        const rivals = [...note.solvers].filter(id => id !== 'player')
            .map(id => es.roster.find(b => b.id === id)).filter(b => b && b.alive);
        if (rivals.length) {
            matchHUD.toast(`RACE! ${rivals.map(r => r.name).join(', ')} ${rivals.length > 1 ? 'are' : 'is'} decoding it too`, 2200);
        }

        const topic = gameState.selectedTopic;
        let challenge;
        if (gameState.questionSource === 'sheet') {
            challenge = this.getSheetChallenge(cycleIndex);
            if (!challenge) {
                matchHUD.toast(NO_MATCH_MESSAGE, 3000);
                return;
            }
        } else {
            challenge = this.getLevelChallenge(cycleIndex);
        }
        if (!challenge) return;

        audioSystem.playBeep(1000, 'square', 0.1);
        note.solvers.add('player');
        const matchId = es.matchId;

        this.terminal.show({
            description: challenge.description,
            initialCode: challenge.initialCode,
            templates: challenge.templates,
            getProxy: challenge.getProxy,
            validate: challenge.validate,
            selfVerify: challenge.selfVerify,
            successMessage: challenge.successMessage,
            failMessage: challenge.failMessage,
            onClose: () => {
                note.solvers.delete('player');
            },
            onSuccess: () => {
                // Ignore a late success if the match ended / restarted / player died meanwhile.
                if (es.matchId !== matchId || !es.matchActive || !es.player.alive) return;
                this.handleSolveSuccess(cycleIndex);
            }
        });
    }

    // Default question bank: difficulty rises one step per level (capped at hard); once capped, deeper
    // levels also draw from other topics and rotate through the hard pool.
    getLevelChallenge(cycleIndex) {
        this.noteChallenges = this.noteChallenges || {};
        if (this.noteChallenges[cycleIndex]) return this.noteChallenges[cycleIndex];   // same note → same question
        const base = gameState.selectedDifficulty;
        const diff = effectiveDifficulty(base, this.levelNumber);
        const topic = questionTopicFor(gameState.selectedTopic, cycleIndex, this.levelNumber, diff === 'hard');
        const used = Object.keys(this.noteChallenges).map(k => this.noteChallenges[k].title);   // never repeat within a level
        const c = getUniqueChallenge(topic, diff, used) || getChallenge(topic, diff, cycleIndex);
        this.noteChallenges[cycleIndex] = c;
        return c;
    }

    // Random uploaded question for this note (matches BOTH topic and difficulty). Remembered per note so
    // re-opening the same note shows the same question; other notes avoid repeating it when possible.
    getSheetChallenge(cycleIndex) {
        this.sheetPicks = this.sheetPicks || {};
        const topic = gameState.selectedTopic;
        // Harder level → harder sheet question, falling back to the chosen difficulty if the sheet has none.
        const wanted = effectiveDifficulty(gameState.selectedDifficulty, this.levelNumber);
        const difficulty = pickSheetQuestion(topic, wanted, []) ? wanted : gameState.selectedDifficulty;
        let pick = this.sheetPicks[cycleIndex];
        if (!pick || pick.topic !== topic || pick.difficulty !== difficulty) {
            const used = Object.keys(this.sheetPicks).filter(k => Number(k) !== cycleIndex).map(k => this.sheetPicks[k].id);
            pick = pickSheetQuestion(topic, difficulty, used);
            if (!pick) return null;
            this.sheetPicks[cycleIndex] = pick;
        }
        return pick.challenge;
    }

    handleSolveSuccess(cycleIndex) {
        audioSystem.playSuccessSound();
        const result = this.enemySystem.completeNote(this.enemySystem.player, cycleIndex);
        if (!result) return;
        // progression objective follows how many notes the player has decoded
        const done = this.enemySystem.player.solved.size;
        if (done >= 1) gameState.setObjective(Math.min(done, this.notes.length));
    }

    openFinaleModal() {
        if (this.finaleTriggered) return;
        this.finaleTriggered = true;

        audioSystem.playSuccessSound();
        const finaleOverlay = document.getElementById('finale-overlay');
        if (finaleOverlay) {
            finaleOverlay.classList.remove('hidden');
            document.exitPointerLock();
        }
    }

    unlockExit() {
        gameState.setFlag('level1_door_fixed', true);
        audioSystem.playSuccessSound();

        this.mainLight.color.setHex(0xffffff);
        this.mainLight.intensity = 2.0;
        this.indicatorMat.color.setHex(0x00ff41);
        this.indicatorMat.emissive.setHex(0x00ff41);
        this.doorLedLight.color.setHex(0x00ff41);
        this.exitCorridorLight.intensity = 1.6;
        gameState.completeObjective(this.notes.length);
    }

    update(delta) {
        this.flickerTimer += delta;

        if (this.flickerTimer > 0.12) {
            this.flickerTimer = 0;
            this.serverLeds.forEach(led => {
                if (Math.random() > 0.65) {
                    led.emissiveIntensity = 0.2 + Math.random() * 0.8;
                }
            });
        }

        if (gameState.getFlag('level1_door_fixed')) {
            if (this.doorMesh.position.x > this.doorOpenX) {
                if (!this.doorSoundPlayed) {
                    audioSystem.playDoorSound();
                    this.doorSoundPlayed = true;
                }
                this.doorMesh.position.x -= delta * 1.5;
                if (this.doorMesh.position.x < this.doorOpenX) {
                    this.doorMesh.position.x = this.doorOpenX;
                }
            }
        }
    }

    unload() {
        this.scene.fog = null;
        this.objects.forEach(obj => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
                else obj.material.dispose();
            }
            this.scene.remove(obj);
        });
        this.objects = [];
    }
}

export default Level1;
