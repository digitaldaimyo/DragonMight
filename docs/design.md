# DragonMight — design baseline

## Approved direction

- Original mobile-first 3D web game.
- Continuous open-world sandbox.
- Real-time with pause and speed controls.
- Ancient dragon awakening after a long slumber.
- Stylized low-poly medieval fantasy.
- The dragon dominates individual armies and nations, but can be defeated by a sufficiently organized five-realm coalition.

## Pillars

1. **Embodied power.** Flying, landing, seeing settlements and personally intervening must feel distinct from a conventional strategy map.
2. **Political asymmetry.** Immediate obedience is not enduring loyalty. Players must reckon with an autonomous society that can eventually cooperate against them.
3. **Living rivalries.** Factions pursue interests without the player's participation.
4. **Consequences, not karma.** Benevolent, coercive and deceptive approaches have advantages and liabilities.
5. **Emergent stories.** Persistent people, obligations, conflicts and incomplete information drive the campaign.

## Realms

| Realm | People | Ruler | Strength |
| --- | --- | --- | --- |
| Ironroot Confederacy | Dwarves | Warden Brannik | Engineering, metallurgy, banking |
| Silverwood Covenant | Elves | Lady Sylvara | Intelligence, magic, diplomacy |
| Crownlands | Humans | King Aldren | Agriculture, logistics, manpower |
| Redmarch Clans | Goblins | Chief Vekka | Mobility, opportunism, trade |
| Emberdeep Compact | Kobolds | Speaker Keth | Mining, alchemy, hidden infrastructure |

Cultures are not deterministic personalities: leaders and institutions must be able to change independently.

## Loop

Explore → observe a conflict or enter a court → intervene, negotiate, or decline → see the immediate physical result → observe delayed diplomatic and economic consequences → adapt. The lair and atlas support long-horizon planning.

A dragon may win a battle and still lose the strategic contest. The world should be prosperous enough to provide benefits, independent enough to maintain itself, and arranged so no overwhelming coalition threatens the dragon.

## v0.1 playable scope

- One approximately 1.1km-square continuous landscape, distinct capital silhouettes, procedural scenery, roads, central river, roost.
- Third-person flight, landing, walking and soaring; spring-centred right-stick head aim/steering, left-stick forward/reverse thrust and banking with neutral hover. Forward and reverse movement follow the head pitch; no climb/dive buttons. Keyboard and mouse equivalents; fire breath, roar, and recovery.
- Five rulers, a starting war, moving armies, simulation-driven field resolution, military recovery.
- Court actions: tribute, protection, aid, mediation, private rumor, intelligence, remission.
- Multi-axis dragon relationships with state-derived public posture, pairwise affinities and war/truce state.
- A hidden coalition begins from shared fear, resentment and growing awareness; contacts can be uncovered, and all five must join and organize before the assault.
- Chronicle, atlas, real-time pause / speed, local save.

## Not yet implemented

Internal leadership succession, full eyewitness/rumor propagation and conflicting beliefs, formal multi-party treaties and contract deadlines, genuinely simulated trade/caravan inventories, many settlements per nation, tactical soldier combat, siege destructibility, deep terrain collision, relics, campaign objectives, audio, cinematic narrative, full anti-dragon arsenal and nuanced intelligence. The visible caravans are illustrative; physical armies are authoritative simulation entities. These are deliberate prototype limitations, not claims of finished features.

## Next playtest gates

- Fly to all five capitals with two fingers; turn, descend, land and take off reliably.
- Understand where an army is and how to attack it without the camera obscuring the dragon.
- Request an audience, get tribute, and return to the 3D world.
- Observe a war with and without the dragon's participation.
- Recover trust with aid/protection; deliberately provoke a coalition through repeated aggression.
- Identify whether the strategic pressure feels legible without revealing entire faction state.
- Profile on actual midrange Android devices, especially draw calls, resolution, battery and sustained frame time.
