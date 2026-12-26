# Vent & Pour: design handoff

Direction: Split Stone with smoke, chosen by Cody on December 25, 2026. Upgraded look approved by Cody on December 26, 2026.
This file stands alone: Claude Code can build from it, the `screenshots/` folder and the source in `../reference/prototype/`. `docs/reference/` stays on Cody's computer as well, because its solver prints every solution.
The source is a working reference for behavior and looks, not production code. Sample data only. Start with `src/lib/rules.ts` (rules), `src/lib/levels.ts` (relics), `src/screens/Bench.tsx` (mold and smoke), `src/lib/look.tsx` (materials, forge, fire, glow) and `src/style.css` (layout).

## Flow

```text
Forge shelf ──pick an unmade relic──> Workbench ──good pour──> Finished relic ──next──> Workbench
    ^                                  │    ^                       │
    │<──────────── Esc ────────────────┘    └──── cast it again ────┤
    └──────────────────────── Forge shelf ──────────────────────────┘
Failed pour: stay on the workbench, holes kept.   Rules: opens over the shelf or workbench.
```

| Screen | Route | Job |
|---|---|---|
| Forge shelf | `#/` | Home, level menu and trophies |
| Workbench | `#/bench/<id>` | Inspect, tip, drill, smoke, pour |
| Finished relic | `#/relic/<id>` | Look, download STL, go on |

IDs: horseshoe, crown, hammer, candle, key, sword, helm, dragon.
Nothing is locked. A stuck player can always try another relic.

## Relics (DEV-192, 193, 195)

Figures come from `check.ts`, which tries every drilling from all six sides. A lower share of working drillings is a rough guide to difficulty, not proof; playtests decide.

| Relic | Tier | Metal, vents | Sides that work | Drillings that work | What it teaches or tests |
|---|---|---|---|---|---|
| Horseshoe | Easy | Bronze, 0 | 5 of 6 | 90% | Dead ends and tipping |
| Crown | Easy | Bronze, 1 | 4 of 6 | 75% | Engraved side, first vent |
| Hammer | Easy | Iron, 1 | 6 of 6 | 29% | Iron's 9-block limit, alone |
| Candlestand | Medium | Bronze, 1 | 2 of 6 | 12% | Engraving rules out four sides |
| Gate Key | Medium | Iron, 1 | 2 of 6 | 10% | As it starts, iron always sets short |
| Sword | Hard | Iron, 1 | 1 of 6 | 2% | The vents and the iron's reach pull against each other |
| Helm | Hard | Iron, 2 | 1 of 6 | 0.05% | Three dead ends, three holes |
| Dragon | Hard | Iron, 2 | 1 of 6 | 0.02% | Showpiece: everything at once |

## Tokens

| Token | Value | Use |
|---|---|---|
| bg | `#171413` | Page behind everything |
| ink / soft | `#f3e8da` / `#c9b8a5` | Main and secondary text |
| line | `#5d5048` | Decorative borders |
| go / go ink | `#ff9a3d` / `#2a1304` | Next action, "New" label |
| focus | `#ffd9a3` | 3px outline, 2px offset |
| engraving | `#ffc85a` on relics, `#6b3a0e` inside the mold | Dark in the mold so it reads against pale clay |
| Radius | 3px | All controls |
| Type | Grenze Gotisch 500/700 for names, Alegreya Sans 500/700/800 for the rest | 15px minimum |
| Targets | 44px minimum on workbench controls | Phone and desktop |

## Look (DEV-198)

`src/lib/look.tsx` holds all of this and knows nothing about the puzzle rules. Keep that split in the build.

| Material | Made from | Tint |
|---|---|---|
| Mold outside | `rock_08`, surface pushed in and out by noise, corners chipped | `#b4bfd6` |
| Cut face | `rock_surface`, flat | `#dbe6ff` |
| Hollow | Plain clay with `rock_surface` relief, edges rounded, corners shaded | `#d08f60` |
| Hollow that was in the removed half | Flat stain on the cut face. It must not look like a hole | `#dba283` |
| Wooden pattern | `brown_planks_03`, darker seam at each block | `#d3a988` |
| Bronze / iron | Full metal, roughness .25 / .3, hammer marks drawn in code | `#ffc46b` / `#cfd6de` |
| Molten metal | Moving noise from dark crust to white heat, bright enough to glow | |
| Wall and hearth / floor / table | `medieval_blocks_03` / `monastery_stone_floor` / `brown_planks_03` | |

- Block seams stay faintly visible on relics, pattern and hollow, because players count blocks for iron.
- Every relic, pattern and hollow uses `softBlocks`: one mesh, rounded outside edges, filled inside corners, no cracks.
- Light: warm key from the upper right, fire from the lower left, cool light from behind. Only the key casts shadows.
- Glow is Three.js `UnrealBloomPass`, strength .3, radius .5, threshold 1.05. Only fire and molten metal should pass the threshold. Rings, bubbles and frost must not.
- Dark gradients sit behind the relic card, links and controls so text keeps its contrast over the wall.
- Shelf pictures are transparent WebP images drawn from the real models by `tools/portraits.mjs`. Redraw them after changing a relic or material.
- Stone and wood textures load before the workbench opens, behind "Heating the forge". Barrels, bucket and hammers arrive after and never hold up play. A texture that fails to load leaves plain color; a missing prop is left out.
- On slow devices the game lowers itself: sharpness, then glow, then resolution. `?look=full` turns that off for screenshots.

## Type and spacing

| Text | Desktop | Phone (760px and under) |
|---|---|---|
| Game title | Grenze Gotisch 700, 76/65 | 54/46 |
| Relic name | Grenze Gotisch 700, 54/51 | 32/30 |
| Tier name | Grenze Gotisch 500, 30/30 | same |
| Commission | Alegreya Sans 500, 18/23 | 17/22 |
| Status | Alegreya Sans 500, 18/25, bold after a failure | 16/22, centered |
| Main button | Alegreya Sans 800, 19 | same |
| Small labels | Alegreya Sans 500, 15 | same |

Spacing: 4px between icon buttons, 8 to 12px inside a control group, 24px between groups, 26px between shelves. Page margins: 24px on the desktop workbench, 12 to 16px on phone. Main buttons are 48px tall; tip and turn buttons are 46px, 44px on phone.

## Layouts

| Screen | Desktop, 1280 × 800 | Phone, 375 × 812 |
|---|---|---|
| Shelf | Title, lead, main button and Rules in a 300px left column that stays in view. Three shelves on the right, three relics each, 15px per block. | One column: title block, then shelves. Still three relics across, 11px per block. Page scrolls down only. |
| Workbench | 3D fills the window. Relic card top left, Forge shelf / Rules / Sound top right, one row of controls along the bottom, status line above it. Wooden pattern on a barrel at the right. | 3D fills the window. Links on the top row, card below. Controls in three rows: tip and turn, cut, smoke and pour. No pattern and no sender's name. |
| Finished | Relic turns in the center. Result line and three buttons in one row below. | Main button full width; the other two share a row. |
| Rules | 620px dialog, keys in two columns | Full width less 24px, keys in one column, scrolls inside |

The camera keeps the whole mold in frame at any window size (`Frame` in `src/lib/three.tsx`).

## Motion

| Moment | Timing | Reduced motion |
|---|---|---|
| Tip or turn | 0.42s, cubic ease-out | Instant |
| Smoke | Climbs 5.5 blocks a second, gone after 3.4s; rings stay | Rings only |
| Pour | Starts at 0.5s. Each layer up adds 0.3s, each block from the hole 0.035s. A block fills in 0.3s | Result after 0.15s |
| Failure | 0.9s after the last block fills | Same step, no wait |
| Mold break | Pieces fly for 2.2s; metal cools over about 3s | Finished relic shown at once |
| Fire, embers, dust, sparks | Always moving; sparks only while pouring | Fire and dust still, no embers or sparks |
| Finished relic | Turns 0.3 radians a second | Still, at a three-quarter angle |
| Shelf hover | Relic lifts 6px in 0.16s | No transition |

## All states

| Where | State | Wording or cue |
|---|---|---|
| Shelf | First visit | "Eight commissions are waiting…" and "Start with The Horseshoe" |
| Shelf | Part done | "4 of 8 relics cast. The rest are still wood." and "Next: The Gate Key" |
| Shelf | All done | "All eight relics are cast…", no main button |
| Shelf | Can't save | Preview wording is preview-only. Build: "This browser can't save progress. Finished relics turn back to wood when you close it." |
| Workbench | Loading | "Heating the forge" |
| Workbench | No 3D | "The forge won't light", with what to try |
| Workbench | Nothing drilled | "Blow smoke to find the dead ends, then pick where to pour." |
| Workbench | Pour hole only | "Now pick where the air gets out, or pour as it is." |
| Workbench | Ready | "Holes are drilled. Pour when you're ready." Pour turns orange |
| Workbench | Smoke | See `smokeText` in `Bench.tsx` for every line |
| Workbench | Refused drill | Low sound and a reason: engraved side, or no holes left |
| Workbench | Pouring | "Pouring. Watch where the metal climbs." Controls off |
| Workbench | Failed | "The pour failed." plus how many blocks and what to change |
| Finished | Cast | "Cast on the first pour." or "Cast on pour 3." |
| Finished | STL made or failed | File name and print size, or "The file couldn't be made. Try again, or use a different browser." |

There is no permission-denied state: the game has no accounts and asks for no permissions.

## Screenshots

`desktop/` is 1280 × 800 and `phone/` is 375 × 812. Shelf images show the full page.
They show the approved look at full quality.
`shelf-first`, `shelf-half`, `shelf-full`, `rules`, `bench-start-<id>` (smoke, as it starts), `bench-ready-<id>` (solved, before the pour), `finished-<id>`, `finished-revisited`, `failed`, `no-3d`.
`bench-ready` images and `tools/tour.mjs` give the solutions away, so they are in `docs/spoilers/`, which `.gitignore` keeps out of the public repository.
They were taken with reduced motion on, so drifting smoke isn't shown; its rings are.

## DEV-190: Stone mold

- Prototype route: `#/bench/crown`
- User goal: see the hollow well enough to choose a side and a hole.
- States: whole, cut at any row, tipped, turned, drilled, engraved top, pouring.
- Interactions: tip buttons, swipe, or A W S D. Turn with Q and E. Cut with the slider or bracket keys. Tap a tile or a hollow block to drill; tap a hole to fill it.
- Phone: the wooden pattern beside the mold is hidden to give the stone room.
- Acceptance:
  - [ ] Tipping clears holes and says so. Turning keeps them.
  - [ ] Every column a drill can reach shows a tile on top. Engraved tiles are hatched and refuse the drill with a reason.
  - [ ] Drilling into a hidden row moves the cut to that row.
  - [ ] Several taps in the same frame all count, in order.

## DEV-191: Smoke and feedback

- Prototype route: `#/bench/sword`
- User goal: know why this side won't work before pouring, and why a pour failed after it.
- States: no smoke, smoke with dead ends open or closed, dead end under undrillable stone, too few holes, blocks too far for iron, trapped-air failure, set-short failure, both failures.
- Interactions: Blow smoke button or B, no limit. Smoke stays on when you turn, clears when you tip or change relic.
- Acceptance:
  - [ ] Every dead end gets one ring on top of the stone, whatever row is cut.
  - [ ] The status line compares dead ends with holes left, and updates as holes change.
  - [ ] Trapped air is round bubbles; set iron is a frost star. Neither relies on color.
  - [ ] A failed pour keeps its holes and opens the cut at the worst row.
  - [ ] Status changes are announced to screen readers.

## DEV-196: Workbench, commissions, shelf

- Prototype routes: `#/`, `#/bench/hammer`
- User goal: pick a relic, know who wants it and what is new about it.
- States: first visit, some finished, all finished, progress can't be saved. The "Preview only" buttons show the first three; remove them in the build.
- Acceptance:
  - [ ] Unmade relics are wood. Finished ones are metal, with "Cast in iron" or "Cast in bronze" and a check mark.
  - [ ] The main button always names the next unmade relic.
  - [ ] The first three relics each show one "New" line. Later ones don't.
  - [ ] Progress survives closing the browser. If saving fails, the shelf says so in plain words.
  - [ ] At 375px wide, three relics fit per shelf with no sideways scrolling.

## DEV-197: Finished relic and STL

- Prototype route: `#/relic/crown`, after pressing Half on the shelf
- User goal: enjoy it, keep it, move on.
- States: just cast, revisited, last one cast, file made, file failed.
- Acceptance:
  - [ ] The relic stands the way it was commissioned, whichever way up it was cast.
  - [ ] One block is 8 mm. The message gives the file name and print size.
  - [ ] Every file is one closed solid. Blocks that meet only at an edge (Helm) get a 2 mm bead.
  - [ ] The next relic is the main button; download and cast again are secondary.
- Sample files made by the prototype are in `../reference/stl/`. None has been printed.
- The hosted preview blocks downloads when it is embedded, and the game can't detect that. Check a real download on the deployed site.
- Engraving is left out of the STL.

## DEV-198: Mold break, look, sound

- Prototype route: any workbench, after a good pour
- Acceptance:
  - [ ] Stone breaks outward, metal cools from orange to its own color in about three seconds, then the panel is usable at once.
  - [ ] Every sound has a visible match. Sound can be turned off from the workbench.
  - [ ] Bench, pour, failure and finished screens match the screenshots at both sizes.
  - [ ] Rings, bubbles, frost, engraved tiles and all text stay easy to read over the new materials.
  - [ ] The hollow still reads as a hollow at every cut and tip.
  - [ ] Runs smoothly on Cody's phone, or steps down by itself without breaking the look.
  - [ ] Every outside asset is listed with its license in the repository.

## DEV-199: Keyboard, touch, reduced motion

- Keys: arrows choose, Space drills, A W S D tip, Q E turn, `[` `]` cut, B smoke, P pour, H rules, Esc shelf.
- Acceptance:
  - [ ] Every relic can be finished with the keyboard alone, and with touch alone.
  - [ ] Focus lands on the mold when the workbench opens and on Next when a relic is finished.
  - [ ] Reduced motion removes rolling, drifting smoke, flying stone and spinning. The information stays.
  - [ ] Without 3D support, a plain message explains what to do.
  - [ ] A switch in Rules turns the letter shortcuts off, and the choice is remembered. Not in the prototype.

## Not tested yet

- Frame rate on a real graphics card or phone. Drawing the Dragon workbench takes about 160 draw calls and 145,000 triangles per frame, shadows and glow included.
- A real phone, the sound, a screen reader, or a printed STL.
- Whether smoke makes the relics too easy, and whether the tier order feels right to people.

## Decided

- The STL doesn't carry the engraving.
- The finished relic doesn't record whether smoke was used.

## Licenses

Grenze Gotisch and Alegreya Sans: SIL Open Font License. React, Three.js, react-three-fiber, Tailwind and Vite: MIT. No outside audio.

Outside art is all from Poly Haven under CC0 (https://polyhaven.com/license), so public use and changes are fine and credit is optional:

| Asset | Source | Used for |
|---|---|---|
| rock_08 | https://polyhaven.com/a/rock_08 | Mold outside, hearth stones |
| rock_surface | https://polyhaven.com/a/rock_surface | Cut face, clay relief |
| medieval_blocks_03 | https://polyhaven.com/a/medieval_blocks_03 | Walls, hearth, shelf background |
| monastery_stone_floor | https://polyhaven.com/a/monastery_stone_floor | Floor |
| brown_planks_03 | https://polyhaven.com/a/brown_planks_03 | Table, pattern, crate, anvil stump, shelf edge |
| cross_pein_hammer | https://polyhaven.com/a/cross_pein_hammer | Hammer on the anvil |
| ornate_war_hammer | https://polyhaven.com/a/ornate_war_hammer | Hammer on the wall |
| wine_barrel_01 | https://polyhaven.com/a/wine_barrel_01 | Barrels |
| wooden_bucket_01 | https://polyhaven.com/a/wooden_bucket_01 | Bucket |

`tools/assets.py` downloads and shrinks them. The shrunk copies are in `../reference/prototype/public/`.
