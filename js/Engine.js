import * as THREE from 'three';
import Arena from './Arena.js';

class Engine {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        // Yaw applied before pitch so looking around doesn't introduce camera roll/drift
        this.camera.rotation.order = 'YXZ';
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);

        this.onWindowResize = this.onWindowResize.bind(this);
        window.addEventListener('resize', this.onWindowResize);

        // Whether the game is actively capturing mouse/keyboard input.
        // Kept separate from document.pointerLockElement because real OS
        // pointer lock can be silently blocked in sandboxed/embedded contexts
        // (e.g. iframes without an explicit "pointer-lock" permission).
        this.isLocked = false;

        // Player controls state
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();

        // Collision / line-of-sight world shared with the AI players
        this.arena = new Arena();
        // Walking speed in m/s (main.js raises it while Speed Boost is active)
        this.moveSpeed = 4.0;
        // True while the player is paralyzed (e.g. hit by a rival's Enemy Scanner)
        this.frozen = false;
        
        this.setupControls();
    }

    setupControls() {
        const onKeyDown = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': this.moveForward = true; break;
                case 'ArrowLeft':
                case 'KeyA': this.moveLeft = true; break;
                case 'ArrowDown':
                case 'KeyS': this.moveBackward = true; break;
                case 'ArrowRight':
                case 'KeyD': this.moveRight = true; break;
            }
        };

        const onKeyUp = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': this.moveForward = false; break;
                case 'ArrowLeft':
                case 'KeyA': this.moveLeft = false; break;
                case 'ArrowDown':
                case 'KeyS': this.moveBackward = false; break;
                case 'ArrowRight':
                case 'KeyD': this.moveRight = false; break;
            }
        };

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);

        // Click to start capturing input. Real OS pointer lock is requested
        // as a best-effort enhancement (hides the cursor, allows infinite
        // mouse movement), but the game no longer requires it to succeed —
        // some embedded/iframe contexts silently refuse pointer lock, and
        // without this fallback that would leave clicking, moving, and
        // looking all appearing to do nothing.
        this.container.addEventListener('click', () => {
            if (this.isUIOpen()) return;
            this.isLocked = true;
            this.container.classList.add('mouse-captured');
            if (!document.pointerLockElement && this.container.requestPointerLock) {
                const req = this.container.requestPointerLock();
                if (req && typeof req.catch === 'function') {
                    req.catch(() => { /* real lock unavailable; fallback still active */ });
                }
            }
        });

        document.addEventListener('pointerlockerror', () => {
            // Real pointer lock failed — fallback (this.isLocked) keeps working.
        });

        document.addEventListener('pointerlockchange', () => {
            // If the browser exits real lock on its own (e.g. user pressed OS Esc),
            // stop capturing so the cursor visibly returns to the player.
            if (!document.pointerLockElement) {
                this.isLocked = false;
                this.container.classList.remove('mouse-captured');
            }
        });

        document.addEventListener('mousemove', (event) => {
            if (this.isUIOpen()) return;
            if (this.isLocked) {
                this.camera.rotation.y -= event.movementX * 0.002;
                this.camera.rotation.x -= event.movementY * 0.002;
                this.camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.camera.rotation.x));
            }
        });
    }

    isUIOpen() {
        const terminal = document.getElementById('terminal-overlay');
        const ledger = document.getElementById('ledger-overlay');
        const keypad = document.getElementById('keypad-overlay');
        const finale = document.getElementById('finale-overlay');
        const death = document.getElementById('death-overlay');
        const menu = document.getElementById('topic-select-overlay');
        
        const terminalActive = terminal && !terminal.classList.contains('hidden');
        const ledgerActive = ledger && !ledger.classList.contains('hidden');
        const keypadActive = keypad && !keypad.classList.contains('hidden');
        const finaleActive = finale && !finale.classList.contains('hidden');
        
        const deathActive = death && !death.classList.contains('hidden');
        const menuActive = menu && !menu.classList.contains('hidden');

        return terminalActive || ledgerActive || keypadActive || finaleActive || deathActive || menuActive;
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    update(delta) {
        if (this.isUIOpen()) {
            this.velocity.set(0, 0, 0);
            return;
        }

        if (this.frozen) {
            this.velocity.set(0, 0, 0);
            return;
        }

        if (this.isLocked) {
            // steady-state speed = accel / damping = moveSpeed (m/s)
            const accel = this.moveSpeed * 10.0;
            this.velocity.x -= this.velocity.x * 10.0 * delta;
            this.velocity.z -= this.velocity.z * 10.0 * delta;

            this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
            this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
            this.direction.normalize();

            if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * accel * delta;
            if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * accel * delta;

            this.camera.translateX(-this.velocity.x * delta);
            this.camera.translateZ(this.velocity.z * delta);
            
            // Enforce room boundaries (-4.2 to 4.2) and solid desk / racks / cover cabinets
            this.arena.resolve(this.camera.position, 0.35);
            this.camera.position.y = 1.7; // Constant player eye height
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }
}

export default Engine;
