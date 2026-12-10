import Level1 from './Level1.js';

class LevelManager {
    constructor(engine, interaction, terminal, abilitySystem, enemySystem, multiplayerSync) {
        this.engine = engine;
        this.interaction = interaction;
        this.terminal = terminal;
        this.abilitySystem = abilitySystem;
        this.enemySystem = enemySystem;
        this.multiplayerSync = multiplayerSync;
        this.currentLevel = null;
        this.levels = {
            'Level1': Level1
        };
    }

    async loadLevel(levelId) {
        if (this.currentLevel) {
            this.currentLevel.unload();
        }
        if (this.enemySystem) {
            this.enemySystem.clearAll();
        }
        if (this.interaction) {
            this.interaction.interactables = [];
        }

        const LevelClass = this.levels[levelId];
        if (LevelClass) {
            this.currentLevel = new LevelClass(this.engine, this.interaction, this.terminal, this.abilitySystem, this.enemySystem, this.multiplayerSync);
            await this.currentLevel.init();
            console.log(`Loaded ${levelId}`);
        }
    }

    update(delta) {
        if (this.currentLevel) {
            this.currentLevel.update(delta);
        }
    }
}

export default LevelManager;
