# Vent & Pour: implementation brief

**Status:** scope, design and upgraded look approved by Cody on December 26, 2026.

You are building a short browser puzzle game. The player is a dwarven moldmaker who tips a stone mold, drills a pour hole and vents, then watches the metal fill it or fail.

## Which source wins

| Question | Source |
|---|---|
| What to build now, and when it's done | The Linear issue |
| Scope, rules, build order | This file |
| Looks, wording, states, motion | `docs/design/HANDOFF.md` and `docs/design/screenshots/` |
| Exact behavior and relic data | `docs/reference/prototype/` |

If two sources disagree, stop and ask Cody.

`docs/spoilers/` holds solved screenshots and a script that plays every solution. It stays on Cody's computer and out of the public repository. `docs/reference/` stays on Cody's computer as well, because its solver prints every solution. `check.ts` prints solutions too, so never show its output to playtesters.

## First release

- Eight relics in easy, medium and hard tiers. Any relic can be opened at any time.
- Four screens: welcome (first visit only, and from a link on the shelf), forge shelf, workbench, finished relic. Rules open in a dialog.
- Trapped air, iron's cooling limit, engraved sides, and smoke.
- Progress saved in the browser. STL download.
- Mouse, touch, keyboard and reduced motion.

**Not included:** accounts, leaderboards, level editor, shop, upgrades, resource gathering, story scenes, realistic fluid physics, app store versions.

## Rules

The relic is a set of hollow blocks on a grid inside solid stone. "Up" is always +y; tipping rotates the blocks.

1. **Holes.** One pour hole, plus up to the relic's number of vents. Vents are optional.
2. **Drilling.** A drill goes straight down from the top and stops at the highest hollow block in that column. Only that block can be opened.
3. **Engraving.** If the top face of that block is engraved, it can't be drilled.
4. **Tipping** puts a new side up and clears all holes. **Turning** spins the mold on its base and keeps them.
5. **Air.** Start at every hole, the pour hole included. Spread to neighboring hollow blocks downward or sideways, never upward. Any block not reached holds trapped air.
6. **Cooling.** Distance is the shortest path through hollow blocks from the pour hole, counting its own block as 1. Iron sets beyond 9. Bronze has no limit. Vents don't add metal.
7. **Result.** The pour works only if no block has trapped air and none is past the limit. If a block has both problems, report trapped air.
8. **Dead ends.** A connected flat group of hollow blocks at one height with no hollow block above any of them. Smoke marks each one that has no hole in it.

Blocks are neighbors only when they share a face. The reference is `src/lib/rules.ts`.

## Relics

Shapes, engraving and commissions are in `src/lib/levels.ts`. Layers run top to bottom, rows back to front, columns left to right.

| Order | ID | Tier | Metal | Vents | Sides that work | Winning drillings / tried |
|---|---|---|---|---|---|---|
| 1 | horseshoe | Easy | Bronze | 0 | 5 of 6 | 45 / 50 |
| 2 | crown | Easy | Bronze | 1 | 4 of 6 | 784 / 1040 |
| 3 | hammer | Easy | Iron | 1 | 6 of 6 | 365 / 1250 |
| 4 | candle | Medium | Bronze | 1 | 2 of 6 | 36 / 297 |
| 5 | key | Medium | Iron | 1 | 2 of 6 | 20 / 194 |
| 6 | sword | Hard | Iron | 1 | 1 of 6 | 6 / 298 |
| 7 | helm | Hard | Iron | 2 | 1 of 6 | 16 / 29210 |
| 8 | dragon | Hard | Iron | 2 | 1 of 6 | 3 / 13880 |

These counts are regression tests. If one changes, a rule or a shape changed.

## Technology

- TypeScript, React and Vite, built as a static site.
- Three.js through react-three-fiber, kept inside the workbench and finished relic views.
- The rules, relic data and solver must not import React or Three.js.
- Tailwind is in the prototype but wasn't in the original stack decision. Keep it or use plain CSS; explain the choice to Cody in DEV-188.
- If 3D proves unworkable on a real phone, the fallback is a 2D cross-section using the same rules. Ask before switching.

## What to reuse

Suggested starting point, to confirm in DEV-188:

- **Port, with tests:** `rules.ts`, `levels.ts`, `stl.ts`. They are compact; make them readable.
- **Use as a behavior reference and restructure:** `useGame.ts`, `three.tsx`, `Bench.tsx`, `Shelf.tsx`, `Finish.tsx`.
- **Keep separate from the rules:** `look.tsx` holds the materials, forge room, fire and glow. The textures, models and shelf pictures are in `public/`.
- **Leave behind:** the "Preview only" buttons, the preview save message, and the test hooks on `window` in production builds.

## Decisions already made

- The repository is public. Putting the playable game online is a separate decision for Cody.
- STL files leave out engraving in the first release.
- The game doesn't record whether smoke was used.
- Letter shortcuts can be switched off in Rules. Key remapping is not in the first release.

## Look and speed

- The approved look is in the handoff's Look section and screenshots. It uses nine outside assets from Poly Haven, all CC0. List them in the repository.
- Bring in the stone, cut face and hollow materials with the stone mold in DEV-190, and test speed on Cody's phone then. Don't leave it until DEV-198.
- The forge room, props, fire, glow and mold break belong to DEV-198.
- Slow devices must step down by themselves. The puzzle stays readable at every step.

## Build order

1. DEV-192 and DEV-194: relic list approved, then a first playtest using the prototype
2. DEV-188: project setup
3. DEV-189: rules and solver
4. DEV-190: stone mold
5. DEV-191: smoke and feedback
6. DEV-193, then DEV-195: relics
7. DEV-196, 197, 198: shelf, finished relic, mold break and sound
8. DEV-199, 200, 202, 203, 201: access, final playtest, welcome screen, its fire and music, release

Setup and rules can start before the playtest, because neither depends on its result.

## Not proven yet

- Frame rate on a real phone or graphics card, and touch and sound on a real phone
- Screen reader use
- Whether any STL prints cleanly
- Whether smoke makes the puzzles too easy, or the tier order feels right
