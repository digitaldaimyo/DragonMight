# DragonMight

**A dragon's power wins battles. A dragon's judgment wins the age.**

DragonMight is an original mobile-first third-person 3D fantasy game about overwhelming personal power and an autonomous political world. Five rival nations could defeat you through sufficient coordination, but they must discover that possibility, agree to cooperate, and develop the means to act.

## Play

[DragonMight on GitHub Pages](https://digitaldaimyo.github.io/DragonMight/) (available when the Pages deployment succeeds).

The first vertical slice is a continuous sandbox with pausable real-time play, an ancient awakened dragon, and stylized low-poly 3D visuals. It is meant to test the intersection of flight, combat, exploration and politics, not to be a content-complete game.

- Touch: left stick flies forward/backward and banks left/right. Release it to hover. Right stick moves the head, aims and steers; release it to level the head. Pitch up/down while flying forward or backward to change altitude. Hold Breath with the left thumb while aiming with the right. Land/Fly toggles flight; Audience opens a nearby court.
- Desktop: W/S flies forward/backward, A/D banks, arrows or held mouse drag aims and steers; Space lands/takes off, F breathes fire, R roars, E requests an audience, M opens the atlas, Esc pauses, T changes time speed.
- Approach settlements and descend before requesting an audience. Use the realm atlas and chronicle to follow wars, tribute and rumors.
- Your browser stores local progress when you play. A new reign replaces that save.

## Development

Node.js 22+ recommended.

```sh
npm ci
npm test
npm run dev
npm run build
```

The Pages workflow builds and tests on pushes to `main`. No backend or third-party runtime CDN is needed.

- [Game design and vertical-slice scope](docs/design.md)
- [Political simulation and validation](docs/simulation.md)

## Milestones

| Milestone | Purpose |
| --- | --- |
| M0 | Design, simulation invariants, first playable scope |
| M1 | Dragon embodiment: flight, camera, terrain, landing, touch controls |
| M2 | Living realms: settlements, trade routes, armies, time |
| M3 | Political engine: autonomous decisions, treaties, beliefs, tribute |
| M4 | Integrated interventions, opposition, progression, recovery, saving |
| M5 | Mobile performance, playtest iteration, world content and polish |

The v0.1 slice samples M1–M4 at prototype depth. The full milestone specification remains the intended direction.
