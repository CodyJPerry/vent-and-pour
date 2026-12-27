<div align="center">

<img src="public/icon.svg" width="88" alt="">

# Vent & Pour

**A short browser puzzle game about casting metal relics in a dwarven forge.**

[**Play it**](https://codyjperry.github.io/vent-and-pour/)

[![Checks](https://github.com/CodyJPerry/vent-and-pour/actions/workflows/checks.yml/badge.svg)](https://github.com/CodyJPerry/vent-and-pour/actions/workflows/checks.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
![React](https://img.shields.io/badge/React-19-149eca)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6)
![Three.js](https://img.shields.io/badge/Three.js-react--three--fiber-000000)

</div>

You are the new moldmaker. Tip a stone mold, drill a pour hole and vents, then watch the metal fill it or fail.

## Contents

- [See it in action](#see-it-in-action)
- [Features](#features)
- [How to play](#how-to-play)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Publishing](#publishing)
- [How it was built](#how-it-was-built)
- [Docs](#docs)
- [License](#license)

## See it in action

https://github.com/user-attachments/assets/bdd5d05f-a20b-41e4-8d81-28eea97604ca

| Forge shelf | Smoke | A failed pour |
|---|---|---|
| ![The forge shelf with all eight relics cast](docs/media/shelf.jpg) | ![Smoke showing where air gets trapped](docs/media/smoke.jpg) | ![Glowing iron filling a mold that will fail](docs/media/pour.jpg) |

Shown with sample progress.

## Features

- Eight relics, from easy to hard. Nothing is locked.
- Trapped air, iron that sets too far from the pour hole, and engraved sides you can't drill.
- Smoke that shows where air gets caught.
- An STL file of each finished relic for 3D printing.
- Mouse, touch, keyboard and reduced motion support.
- No account, ads or tracking. Progress stays in your browser.
- Sound effects and music made in code.

## How to play

1. **Read the mold.** Each relic is a hollow inside a block of stone. Tip it to choose which side faces up.
2. **Drill your holes.** One lets the metal in. The others let the air out.
3. **Pour.** If it fails, the game tells you why, and you can try again as often as you like.

## How it works

The rules are plain TypeScript with no React or Three.js imports, so they can be tested without drawing anything.

```mermaid
flowchart LR
  Input[Mouse, touch, keys] --> Bench[Workbench state]
  Bench --> Rules[Rules: tip, drill, pour, smoke]
  Rules --> Bench
  Bench --> Scene[3D forge with react-three-fiber]
  Rules --> STL[STL print file]
  Bench --> Save[Progress in the browser]
```

The puzzle counts for each relic are regression tests, so a changed rule or shape shows up right away. The 3D code loads with the workbench and finished relic views, and picture quality steps down on slower devices.

## Quick start

You need [Node.js](https://nodejs.org) 24 or newer.

```sh
git clone https://github.com/CodyJPerry/vent-and-pour.git
cd vent-and-pour
npm install
npm run dev
```

Open the address it prints. To play on a phone on the same Wi-Fi, run `npm run dev -- --host`. Add `?fps` to the address to measure speed.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the game locally |
| `npm test` | Run the tests |
| `npm run typecheck` | Check types |
| `npm run build` | Make a production build |
| `npm run check` | All of the above checks and the build |

GitHub runs the checks on every change.

## Publishing

Merging never changes the live game. To publish `main`, open **Actions**, choose **Publish**, then **Run workflow**.

## How it was built

I chose the direction, approved the design, relics and wording, tested the builds on a laptop and a phone, and decided what shipped. Coding agents wrote the code, tests, sound effects and music, and drew the game's own shapes and pictures. The stone and wood textures, barrel, bucket and hammers come from [Poly Haven](https://polyhaven.com) (CC0).

## Docs

See the [docs index](docs/README.md).

## License

[MIT](LICENSE). Third-party material keeps its own license, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
