# Vent & Pour

A short browser puzzle game. You are a dwarven moldmaker: tip a stone mold, drill a pour hole and vents, then watch the metal fill it or fail.

Eight relics wait on the forge shelf, from easy to hard. Blow smoke to see where air gets trapped, and download each finished relic as an STL file for 3D printing. The browser remembers your progress.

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

## Publish it

Merging never changes the live game. To publish `main`, open **Actions** on GitHub, choose **Publish**, then **Run workflow**. GitHub Pages must be turned on first, with GitHub Actions as its source.

## More

- [Implementation brief](docs/BRIEF.md): scope, rules and build order
- [Design handoff](docs/design/HANDOFF.md): looks, wording, states and motion
- [Prototype notes](docs/prototype-notes.md): what is kept from the prototype and what is rewritten
- [Release handoff](docs/release-handoff.md): what was built, who did what, and known limits
- [Third-party material](THIRD-PARTY.md): fonts, libraries, art and their licenses

## License

[MIT](LICENSE). Third-party material keeps its own license.
