# The Fifth Banner adoption — v0.3.0

## Baseline

The player-facing prototype supplied as `The Fifth Banner (1).zip` is the foundation for DragonMight going forward. Preserve its title, art direction, dialogue, characters, mechanics, and controls during the adoption. The earlier implementation remains recoverable through the legacy branch and commit history.

The source consists of 14 ordered classic scripts:

- `data.js`: nations, places, roads, characters and perks
- `sim.js`: political state, relationships, tribute, wars, witnesses, couriers, coalitions and endings
- `story.js`, `intro.js`: authored conversations, errands, and opening arc
- `world.js`, `life.js`, `farms.js`: terrain, structures, inhabitants, livelihoods and environmental systems
- `dragon.js`, `combat.js`, `armies.js`, `raids.js`: player embodiment, combat, marching armies, raids and fallout
- `ui.js`, `mapview.js`, `main.js`: HUD, ledger, map, input, saving and frame loop

## Integration changes

- Keep the existing GitHub Pages pipeline and deployment address.
- Use the original pinned Three.js version and original display typefaces, bundled locally.
- Adapt the page metadata for standalone hosting.
- Remove optional Claude-specific cloud-save and hot-reload hooks. Keep the existing `fifthbanner.save` and `fifthbanner.opt` local-storage keys.
- Add deterministic tests of the existing political rules, separate from WebGL.
- Keep all other game source unchanged at this adoption milestone.

The new baseline's campaign and controls are not intended to be backward-compatible with the old DragonMight prototype. The game uses local browser storage; saves cannot automatically follow a player from a different origin or device.

## Development principles

Grow the playable experience before undertaking broad architecture changes. Keep the narrative personality and world density of the adopted game. Introduce simulation improvements behind tested interfaces where practical. Prioritize changes that become tangible in the world — couriers, negotiations, battles, supplies, evidence, witnesses — over additional statistics alone.

The supplied simulation remains a mix of scripted narrative, rule-based politics, randomized outcomes and spatial entities. Autonomous ruler models and deeper strategic planning are future work, not features added by adoption. Establish real mobile playtest baselines before altering control feel or performance settings.
