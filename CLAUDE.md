# Vent & Pour

Read `docs/BRIEF.md` first, then the Linear issue you're working on (team DEV, project "Vent & Pour").

## Working rules

- Work on one Linear issue at a time. Start with a short plan and wait for Cody to agree.
- Cody directs and reviews. He doesn't hand-code. Explain each main technical choice in plain terms: what you chose, what you rejected and why.
- Build only what the issue covers. Suggest anything else; don't add it.
- Check every acceptance criterion and say how you checked it. If you couldn't check one, say so. Never tick real-phone, print or playtest items without a person having done them.
- Protect tests and accessibility when time is short.
- The repository is public. Every commit and its history can be read by anyone, so never commit secrets, personal details, private links or anything in `.gitignore`.
- Ask before creating the repository, the first push, deploying the game, or changing scope.
- Ask before changing Linear beyond the status of the current issue.
- Record the license of anything not made in code.
- Use only original work or material with a license that allows it.

## Code

- Rules, relic data and solver are plain TypeScript with no React or Three.js imports.
- The solver counts in the brief are regression tests.
- Don't reveal solutions in the interface, screenshots or playtest material.

## Commands

- Install: `npm install`
- Start: `npm run dev`
- Test: `npm test`
- Type check: `npm run typecheck`
- Build: `npm run build`
- All checks: `npm run check`
