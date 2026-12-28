# DragonMight

**A dragon's power wins battles. A dragon's judgment wins the age.**

DragonMight is an original mobile-first, third-person 3D fantasy game built around the tension between overwhelming personal power and an autonomous political world. Five rival nations could defeat the player through a sufficiently coordinated coalition, but they must discover that possibility, agree to cooperate, and develop the means to act.

## Design status

Pre-production. The design documents establish a proposal for review rather than a frozen implementation contract.

- [Game design and first vertical slice](docs/design.md)
- [Political simulation and validation](docs/simulation.md)

## Project direction

- Mobile-first browser game with dual-stick touch controls and desktop equivalents.
- One continuous landscape with distinct settlements, travel, trade, battles, and a dragon's mountain lair.
- A deterministic, autonomous simulation decoupled from local 3D presentation.
- Diplomacy, tribute, favors, protection, war, espionage, and potentially treachery.
- Static hosting through GitHub Pages via Actions; no mandatory back end.

## Milestones

| Milestone | Purpose |
| --- | --- |
| M0 | Agree on the design, simulation invariants, and first playable scope |
| M1 | Dragon embodiment: flight, camera, terrain, landing, touch controls |
| M2 | Living realms: settlements, trade, armies, time, local representations |
| M3 | Political engine: autonomous decisions, treaties, beliefs, tribute |
| M4 | Integrated interventions, opposition, recovery, and save/load |
| M5 | Mobile performance, scenario testing, polish, and playtest iteration |

The early vertical slice is intended to test the core experience, not to represent a content-complete world.
