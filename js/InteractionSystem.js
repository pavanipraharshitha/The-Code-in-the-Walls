import * as THREE from 'three';

class InteractionSystem {
    constructor(camera, scene) {
        this.camera = camera;
        this.scene = scene;
        this.raycaster = new THREE.Raycaster();
        this.raycaster.far = 3.5; // Interaction distance
        this.interactables = [];
        this.prompt = document.getElementById('interaction-prompt');
    }

    addInteractable(object, onInteract, promptText) {
        object.userData.interactable = true;
        object.userData.onInteract = onInteract;
        object.userData.promptText = promptText || 'Interact';
        this.interactables.push(object);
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

    update() {
        if (this.isUIOpen()) {
            this.prompt.classList.add('hidden');
            this.currentTarget = null;
            return;
        }

        this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
        const intersects = this.raycaster.intersectObjects(this.interactables, true);

        if (intersects.length > 0) {
            const object = this.findInteractableParent(intersects[0].object);
            if (object) {
                this.prompt.textContent = `[E] ${object.userData.promptText}`;
                this.prompt.classList.remove('hidden');
                this.currentTarget = object;
                return;
            }
        }

        this.prompt.classList.add('hidden');
        this.currentTarget = null;
    }

    findInteractableParent(object) {
        let current = object;
        while (current) {
            if (current.userData.interactable) return current;
            current = current.parent;
        }
        return null;
    }

    handleInput(event) {
        if (this.isUIOpen()) return;

        if (event.code === 'KeyE' && this.currentTarget) {
            this.currentTarget.userData.onInteract();
        }
        
        if (event.code === 'KeyL') {
            document.dispatchEvent(new CustomEvent('toggleLedger'));
        }
    }
}

export default InteractionSystem;
