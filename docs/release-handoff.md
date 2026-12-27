# Release handoff

For whoever writes about Vent & Pour. Posts and announcements need Cody's approval first.

## What it is

A short browser puzzle game. You are a dwarven moldmaker: tip a stone mold, drill a pour hole and vents, then watch the metal fill it or fail. There are eight relics, and each finished one can be downloaded for 3D printing.

It runs on a computer or phone with 3D graphics. There is nothing to install and no account. It has no ads or tracking, and progress stays in the player's browser.

## Who did what

- **Cody Perry** chose the direction, approved the design, relic list and wording, tested the builds on a laptop and phone, and decided what shipped.
- **Coding agents** wrote the code, tests, sound effects and welcome music, and drew the game's own shapes and pictures.
- **Poly Haven** made the stone and wood textures and the barrel, bucket and hammer models. The fonts and libraries are open source. See [third-party material](../THIRD-PARTY.md).

Please don't say that Cody coded the game by hand.

## What was planned and built

| Item | Result |
|---|---|
| Eight relics in easy, medium and hard tiers | Met |
| Trapped air, quick cooling and engraved faces | Met |
| Commissions, metals and a forge shelf | Met |
| Browser-saved progress | Met |
| STL download | Met |
| Mouse, touch, keyboard and reduced motion | Met |
| Nothing from the "not included" list | Met |

## Checks

- All eight print files pass a slicer's check.
- Automated accessibility checks find no errors.

## Known limits

- On narrow phones the drill spots are small. Tapping inside the hollow is easier than tapping the top.
- The fire keeps moving, so the welcome and workbench use more battery than a still page. Reduced motion stops it.
- Browsers block sound until the player's first press, so the welcome music can't start by itself.
- Clearing the browser's data clears progress. It doesn't follow the player to another device.

## Before you post

Keep claims about testing, accessibility and printing to what this page says.

Don't share pictures of a mold that's drilled correctly. They give the answer away.
