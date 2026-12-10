# Project Plan: The Code in the Walls (Mystery Investigation Programming Game)

## 1. Game Overview
"The Code in the Walls" is a first-person atmospheric mystery game where the player uncovers a digital haunting by solving environmental and programming puzzles. The game blends high-fidelity 3D exploration with terminal-based coding challenges.

## 2. Modular Architecture & Systems
To ensure scalability (multiplayer, future levels, NPCs), the game will follow a decoupled system architecture:
- **Core Engine (`Engine.js`):** Manages the Three.js lifecycle (Scene, Camera, Renderer).
- **Level Manager (`LevelManager.js`):** Loads/unloads level modules.
- **Investigation System (`InvestigationSystem.js`):** Tracks clues, evidence, and the "Clue Ledger."
- **Terminal System (`TerminalSystem.js`):** The bridge between the player's code and the game world. Provides a sandboxed environment where player scripts interact with `WorldProxy` objects.
- **Interaction System (`InteractionSystem.js`):** Raycasting and event handling for 3D objects.
- **State System (`GameState.js`):** A persistent store for progression, inventory, and environment state.

## 3. Investigation-Driven Programming
Challenges are framed as "Digital Forensics" or "System Overrides":
- **Repairing Corrupted Logic:** A security door is stuck in an infinite loop due to "interference." Fix the code to stabilize the system.
- **Data Analysis:** Search a large array of log entries for a specific timestamp or keyword to find a hidden passcode.
- **Restoring Power:** Distribute energy across a grid using a simple optimization script.
- **Deciphering Evidence:** Write a function to shift characters in a "corrupted" string to reveal a hidden message.

## 4. Level 1: "The Silent Server Room"
### Setting
A cold, dimly lit server room with flickering fluorescent lights and a constant low-frequency hum.

### Interaction Points
- **Desk Terminal:** The primary interface for programming puzzles.
- **Scattered Notes:** Physical clues hidden under desks or pinned to walls.
- **Locked Archive Cabinet:** Requires a logic puzzle solution.

### Puzzles
1. **The Logic Puzzle (Observation):** Three binary switches on a wall. The player must find the "On/Off" sequence hidden in the flickering pattern of a specific ceiling light.
2. **The Programming Puzzle (The Breach):** Once the terminal is reached, the player must fix a `for` loop that is "infinite" (simulated), causing the door lock to overheat.
    - *Goal:* Rewrite the loop condition to properly cycle power to the door.

### Clue/Evidence
- Discovering a log file: `LOG_01_THE_ANOMALY.txt` – hinting at a previous developer who "heard voices in the code."

## 5. Visual & Audio Strategy
- **Visuals:** Heavy use of post-processing (Bloom, Grain, Chromatic Aberration) to create a "glitchy" feel.
- **Audio:** Procedural ambient drones using Web Audio API.

## 6. Implementation Phases (Post-Approval)
1. **Phase 1: Foundation.** Setup Three.js scene, player controller, and interaction raycaster.
2. **Phase 2: The Terminal.** Build the overlay UI for the code editor and the evaluation logic.
3. **Phase 3: Level Design.** Create the room geometry, lighting, and interactable assets.
4. **Phase 4: Puzzle Logic.** Implement the switch logic and the programming challenge validator.
5. **Phase 5: Atmosphere.** Add shaders, audio, and the "Clue Ledger."

---
*Next Step: Awaiting user approval to begin implementation of Phase 1.*
