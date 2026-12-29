# DragonMight — The Fifth Banner

**You can beat any one nation, and even two. Never let them find out what five could do.**

DragonMight now uses **The Fifth Banner**, the user-supplied original game prototype, as its active playable foundation. Fly an ancient dragon over a medieval fantasy land, meddle in five nations' rivalries, and survive the political consequences of your power.

[Play The Fifth Banner on GitHub Pages](https://digitaldaimyo.github.io/DragonMight/)

The earlier DragonMight v0.2.1 prototype is preserved in the [legacy/dragonmight-v0.2.1 branch](https://github.com/digitaldaimyo/DragonMight/tree/legacy/dragonmight-v0.2.1). Its separately keyed browser saves are not converted into The Fifth Banner's different campaign format.

## Play

- **Touch:** use the left thumb to fly and the right thumb to steer. Hold Fire to breathe flame; tap Claw for the timed swoop, Surge to accelerate, Roar to intimidate, and Land to land or speak. Follow the in-game coaching and opening story.
- **Desktop:** WASD to fly, mouse to steer, Space or mouse button to breathe fire, E for Claw, F to land, M to open the map.
- The map and ledger provide nations, errands, news and endings.
- Progress is saved in this browser; continue from the title screen. No account or backend is needed.

## Development

Node.js 22 or newer is recommended.

```sh
npm ci
npm test
npm run build
npm run preview
```

`npm run dev` builds and serves the same static output; rebuild after editing the game. GitHub Actions runs the tests and builds the `dist/` directory for Pages on pushes to `main`.

The game is delivered as ordered classic scripts, preserving the original shared global scope. The build copies Three.js 0.160.0 and the original Grenze/Grenze Gotisch fonts from pinned NPM packages, including their licenses, so the deployed game needs no external runtime CDN or Claude-specific platform services.

See [the adoption notes](docs/adoption.md) for the baseline and next development principles.
