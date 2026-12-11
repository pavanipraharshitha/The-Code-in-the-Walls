<div align="center">

# The Code in the Walls

**A browser-based 3D survival game where every algorithm you solve becomes a weapon.**

Explore a locked-down server room, decode hidden notes by solving Data Structures & Algorithms challenges, unlock combat powers, and outlast rival players who are doing the same.

<img src="docs/images/03-gameplay.png" alt="Gameplay: first-person view of the server-room arena with health bar, scoreboard, mission objective and level badge" width="860">

</div>

---

## Table of contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [How a match works](#how-a-match-works)
- [Level progression](#level-progression)
- [Controls](#controls)
- [DSA content](#dsa-content)
- [The in-game code editor](#the-in-game-code-editor)
- [Getting started](#getting-started)
- [Offline play](#offline-play)
- [Project structure](#project-structure)
- [Tech stack](#tech-stack)
- [Roadmap](#roadmap)
- [Browser support and known limitations](#browser-support-and-known-limitations)
- [License](#license)

## Overview

*The Code in the Walls* turns practising Data Structures & Algorithms into a survival game. There is no backend and nothing to install except a static file server: the game is plain JavaScript (ES modules) and [Three.js](https://threejs.org/), and it runs entirely in the browser.

You are dropped into a 3D arena with computer-controlled rivals. Everyone is unarmed at the start. The only way to get a weapon or a power is to find a physical note, open its terminal, and solve a coding challenge. Solve it and the power is yours immediately; get stuck and a rival may get there first.

## Screenshots

| Choose your DSA skill path | Pick a difficulty |
| :---: | :---: |
| <img src="docs/images/01-topic-select.png" alt="Start menu with seven DSA topics and an offline-ready status line" width="420"> | <img src="docs/images/02-difficulty-select.png" alt="Difficulty selection step after choosing a topic" width="420"> |

| Solve challenges in the in-game terminal | Clear, honest error messages |
| :---: | :---: |
| <img src="docs/images/04-code-editor-success.png" alt="Code editor with line numbers showing a correct JavaScript solution and a success message" width="420"> | <img src="docs/images/05-syntax-error.png" alt="Code editor showing a JavaScript syntax error and the message that nothing was executed" width="420"> |

## Features

- **First-person 3D survival gameplay** built with Three.js: movement, shooting, health, line-of-sight and cover.
- **Rival bots** with three skill tiers (rookie, veteran, elite). They search for notes, solve them, fight, flee and use the same powers you do.
- **Level-based progression.** Each level adds more rivals, sharper enemies, harder questions and a new set of powers. There are no rounds or waves: everyone explores and competes continuously inside a level.
- **Powers earned by solving notes:** a weapon, shields, speed boosts, enemy detection, teleport, decoys and stealth.
- **42 built-in DSA challenges** across 7 topics and 3 difficulty levels, with a different question for every note in a level.
- **Bring your own questions.** The *My Problem Sheet* option imports questions from a document (PDF, Word `.docx`, PowerPoint `.pptx` or text).
- **In-game code editor** with line numbers, auto-indent, Tab support, clear syntax and runtime errors, and a hard execution time limit.
- **Fair play by design:** other players' note counts and powers are never shown on the scoreboard.
- **Works offline.** After the first visit the game installs itself as a Progressive Web App (PWA) and starts with no network.

## How a match works

1. Pick a **DSA topic** and a **difficulty**.
2. Explore the arena and find a **physical note**. Press `E` next to it to open its terminal.
3. **Solve the challenge** in the code editor. The moment it passes you receive the next power for the current level.
4. Use your powers against rivals who are racing for the same notes, then **be the last one standing** with every note decoded to clear the level.
5. Move on to the next level: more rivals, harder algorithms, new powers.

Powers last for the rest of the current level, and every level starts you from scratch.

## Level progression

The reward for your *N*-th solved note in a level is the *N*-th entry of that level's row below. Rivals follow exactly the same table.

| Level | Notes | Powers earned, in order | Rivals | DSA difficulty |
| :---: | :---: | --- | :---: | --- |
| **1** | 3 | Blaster · Kinetic Shield · Speed Boost | 3 | Your chosen difficulty |
| **2** | 4 | Rapid Blaster · Aegis Shield · Enemy Detection · Overdrive Sprint | 4 | One step harder (up to Hard) |
| **3** | 4 | Piercing Blaster · Bulwark Shield · Threat Radar · Phase Shift | 4 | Hard, mixed topics |
| **4** | 5 | Piercing Repeater · Bulwark Shield · Overdrive Sprint · Decoy Clone · Stealth Cloak | 5 | Hard, mixed topics |
| **5+** | 5 | Overload Cannon · Bulwark Shield · Phase Shift · Threat Radar · Decoy Clone | 5 | Hard, mixed topics |

- **Weapons** kill in one hit. From level 3 the weapon's shots break through shields, and higher tiers fire faster and farther.
- **Enemies get stronger every level:** they solve notes faster, react quicker and aim better. From level 3 there are no rookies, and from level 5 every rival is elite.
- **Each level is darker and redder** than the last.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look (click the game to capture the mouse) |
| Left click or `Q` | Shoot (after you have decoded your first note) |
| `E` | Read a note / open its terminal |
| `F` | Use the selected power |
| `1` – `5` | Switch between the powers you have earned |
| `Esc` | Close the terminal |

## DSA content

| Topic | Examples of what you solve |
| --- | --- |
| Arrays | Maximum element, filtering and summing values |
| Strings | Counting and manipulating characters |
| Searching | Linear and binary search |
| Sorting | Ordering data |
| Stack / Queue | Balanced brackets and similar problems |
| Recursion | Factorial, Fibonacci |
| Graphs | Adjacency and traversal problems |

Every topic has easy, medium and hard questions. The answer to each challenge is checked automatically by comparing the program's `result` with the expected value, and a starter template that has not been changed is never accepted as a solution.

## The in-game code editor

Each note opens a terminal with the problem statement and a code editor.

- **Editing:** line numbers, monospace font, automatic indentation on Enter, Tab and Shift+Tab indentation, smart backspace and brace handling.
- **Errors:** syntax errors are reported before anything runs (with the real message), runtime errors are shown clearly, and a failed run never counts as a success.
- **Safety:** JavaScript runs in a throw-away **Web Worker** with no access to the game page or the network, a hard 3-second time limit, and loop protection against infinite loops.

> **Languages.** JavaScript is the only language that currently runs. The language selector also lists Python, C, C++ and Java, but they are **not implemented yet**: selecting one shows "*… is not configured*" and runs nothing. Code is never silently executed as JavaScript. See the [Roadmap](#roadmap).

## Getting started

### Requirements

- A modern desktop browser (Chrome or Edge recommended)
- [Node.js](https://nodejs.org/) 18 or newer **or** any static web server (for example Python)

### Run it

```bash
git clone https://github.com/<your-username>/the-code-in-the-walls.git
cd the-code-in-the-walls
npm start
```

`npm start` runs a small local static server. Open the address it prints (usually <http://localhost:3000>) in your browser.

No Node.js? Any static server works, for example:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

> Do not open `index.html` by double-clicking it. Browsers block ES modules and service workers on `file://` pages, so the game must be served over `http://localhost` or HTTPS.

### Developer commands

| Command | What it does |
| --- | --- |
| `npm start` | Serve the game locally |
| `npm run vendor` | Rebuild the bundled libraries in `vendor/` from `node_modules` |
| `npm run build:offline` | Regenerate `precache-manifest.js` (the offline file list and version hash) |
| `npm run prepare:offline` | Run both of the above |

**Important:** the service worker serves cached files first. After you change any file under `js/`, `index.html`, `styles.css`, `vendor/` or `icons/`, run `npm run build:offline`, otherwise browsers that visited before keep using the old files. Open the game with `?nosw` to remove the service worker and its cache while debugging. More detail is in [`OFFLINE.md`](OFFLINE.md).

## Offline play

All code and libraries are served from the project folder (there are no CDN requests), and a service worker caches them.

1. Open the game once while online. The start menu shows **"OFFLINE READY ✓"** when everything is cached.
2. After that the game starts without a network connection.

Offline mode needs `localhost` or HTTPS. Updates are downloaded in the background and applied once all game tabs have been closed.

## Project structure

```text
.
├── index.html               # Page shell, menus and terminal markup
├── styles.css               # All styling
├── sw.js                    # Service worker (offline cache)
├── manifest.webmanifest     # PWA manifest
├── precache-manifest.js     # Generated: offline file list + version
├── js/
│   ├── main.js              # Game bootstrap, HUD, input, level flow
│   ├── Engine.js            # Three.js scene, renderer, camera, movement
│   ├── Arena.js             # The 3D arena and collision
│   ├── EnemySystem.js       # Rival bots, combat, notes and scoring
│   ├── AbilitySystem.js     # Powers (shield, speed, detection, teleport, ...)
│   ├── LevelProgression.js  # Per-level notes, powers, enemy and DSA scaling
│   ├── levels/              # Level setup and note placement
│   ├── ChallengeBank.js     # Built-in DSA challenges
│   ├── CustomSheet.js       # "My Problem Sheet" question import
│   ├── DocImport.js         # PDF / DOCX / PPTX / text reader
│   ├── TerminalSystem.js    # In-game code editor and terminal
│   ├── LanguageEngine.js    # Facade the terminal uses to run code
│   ├── runtimes/            # Language runtime registry, JavaScript Worker runner
│   └── offline.js           # Service-worker registration and status
├── vendor/                  # Three.js, jszip, pdf.js (served locally)
├── scripts/                 # vendor.mjs, build-precache.mjs
└── icons/                   # PWA icons
```

## Tech stack

- **Rendering:** [Three.js](https://threejs.org/) (r160, bundled in `vendor/`)
- **Language:** vanilla JavaScript (ES modules), HTML and CSS, with no framework
- **Isolation:** Web Workers for running player code
- **Offline:** Service Worker and Cache Storage (PWA)
- **Document import:** [jszip](https://stuk.github.io/jszip/) and [pdf.js](https://mozilla.github.io/pdf.js/)
- **Build tooling:** [esbuild](https://esbuild.github.io/), used only to bundle `vendor/`

## Roadmap

- [x] First-person 3D arena with rival bots, combat and powers
- [x] Level-based progression with escalating enemies, questions and powers
- [x] 42 DSA challenges across 7 topics and 3 difficulties, with no repeated question inside a level
- [x] In-game editor with line numbers, auto-indent and clear errors
- [x] Isolated JavaScript execution with time limits and loop protection
- [x] Offline play as a Progressive Web App
- [ ] **Python** support using Pyodide (planned; downloaded once, then offline)
- [ ] **C and C++** support using a WebAssembly compiler (planned; optional download)
- [ ] **Java** support (planned; depends on finding a browser runtime that works offline)

A language is only listed as supported once it has passed real execution tests: valid code, syntax errors, wrong-language code, input and output, infinite loops, and offline use.

## Browser support and known limitations

- Developed and tested in **Chromium** (desktop). Firefox, Safari and mobile browsers have **not** been tested.
- Only **JavaScript** can be run in the editor today; the other listed languages are placeholders.
- The code-editor window can be taller than very small screens (about 720 px high or less), which may push the execute button partly out of view.
- JavaScript runs have a time limit but no memory cap.
- Offline mode needs `localhost` or HTTPS, and one online visit to cache the files.

## License

*No license has been chosen yet.* Add a `LICENSE` file (for example MIT) and update this section before publishing.
