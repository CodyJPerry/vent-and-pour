# Vent & Pour

A short browser puzzle game. You are a dwarven moldmaker: tip a stone mold, drill a pour hole and vents, then watch the metal fill it or fail.

**Status:** in progress. You can tip, cut, drill, blow smoke and pour. All eight relics open from the forge shelf, and the browser remembers which ones you've cast. Each finished relic can be downloaded as an STL file for 3D printing.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints.

To measure speed, add `?fps` to the address. To play on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the Network address it prints.

## Check it

```sh
npm run check
```

This runs the type check, the tests and a production build. GitHub runs the same checks on every change.

## More

- [Implementation brief](docs/BRIEF.md): scope, rules and build order
- [Design handoff](docs/design/HANDOFF.md): looks, wording, states and motion
- [Prototype notes](docs/prototype-notes.md): what is kept from the prototype and what is rewritten
- [Third-party material](THIRD-PARTY.md): fonts, libraries, art and their licenses

## License

[MIT](LICENSE). Third-party material keeps its own license.
