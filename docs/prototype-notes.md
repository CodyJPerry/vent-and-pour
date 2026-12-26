# Prototype notes: keep or rewrite

For DEV-188. The prototype proves the puzzles and the look. It isn't production code: most files are dense and mix several jobs. Nothing has been copied from it yet.

## Decisions

| Prototype file | Decision | Why | Issue |
|---|---|---|---|
| `rules.ts` | Port, with tests | Correct and independent. Needs readable names and layout | DEV-189 |
| `levels.ts` | Port, with tests | Approved relic shapes and wording | DEV-189, 193, 195 |
| `check.ts` | Rewrite as tests | It only checks that each relic can be solved, not the exact counts in the brief. The tests must not print solutions | DEV-189 |
| `useGame.ts` | Restructure | Mixes game rules, timing, sound and messages. Splitting them makes each testable | DEV-190, 191 |
| `Bench.tsx`, `three.tsx`, `ui.tsx` | Restructure | Good behavior reference, but each file does too much | DEV-190, 191 |
| `Shelf.tsx`, `Finish.tsx`, `Rules.tsx` | Restructure | Mostly sound. Needs saving and a switch for letter shortcuts | DEV-196, 197, 199 |
| `look.tsx` | Port in parts | Holds the approved look. Stone materials come first, the forge room later | DEV-190, 198 |
| `sfx.ts` | Port | Small, and uses no outside audio | DEV-198 |
| `stl.ts` | Port, with tests | Its meshes are already closed | DEV-197 |
| `style.css` | Rewrite in pieces | Sizes and colors are right. Move each part over with its screen | Each screen |
| `public/` art | Copy when used | Keeps unused files out of the repository | DEV-190, 196, 198 |

## Left behind

- The "Preview only" buttons and the message about not saving
- The test hooks on `window`
- Tailwind
- Google Fonts links

## Problems to fix, not copy

- **Cut slider:** arrow keys move the drill cursor instead of the slider.
- **Hidden rows:** after the pour hole is placed, drilling a vent in a hidden row by keyboard doesn't move the cut there.
- **Cooling:** metal left in a failed mold cools in 2 seconds. The approved time is about 3.
- **Look and rules:** `look.tsx` should know nothing about the game, but it imports from `rules.ts` and `useGame.ts`.
- **Rules dialog:** the H shortcut works but isn't listed.

## Main choices for the new project

- **Plain CSS, not Tailwind.** The prototype's styles were already almost all handwritten, so Tailwind would add a tool for little use.
- **Vitest, not Jest.** It shares Vite's setup, so there is one configuration instead of two.
- **Fonts stored with the game, not loaded from Google.** Players' browsers don't contact Google, and the fonts can't go missing if Google is blocked.
- **3D loads separately.** The title appears without waiting for Three.js, and still appears if 3D isn't available.
