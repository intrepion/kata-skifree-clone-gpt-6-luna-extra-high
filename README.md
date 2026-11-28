# Powderline

## Play online

[Play Powderline](https://intrepion.github.io/kata-skifree-clone-gpt-6-luna-extra-high/) — free, playable in your browser.

A small browser-playable downhill skiing arcade game inspired by the classic SkiFree. Dodge the trees, collect slalom gates, hop over trouble, and see how long you can stay ahead of the yeti.

## Play

Open `index.html` in a modern browser. There are no build steps, packages, or server dependencies.

## Controls

| Key | Action |
| --- | --- |
| ← / A, → / D | Steer |
| ↑ / W | Build speed |
| ↓ / S | Brake |
| Space | Jump |
| P / Esc | Pause or resume |
| Enter | Start or replay |

On touch screens, use the on-screen left, jump, and right buttons. The best distance is saved in local browser storage.

## Arcade metadata

See [docs/arcade-metadata.md](docs/arcade-metadata.md) for the game-owned manifest and screenshot provenance.

## TypeScript source

Run `npm ci`, `npm run typecheck` and `npm run build` before committing `game.ts` and its emitted `game.js`. Pages continues to serve `game.js` directly.
