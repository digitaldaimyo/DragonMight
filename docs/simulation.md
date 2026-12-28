# Political simulation

## State and invariants

The simulation is seeded and independent of Three.js. Each realm tracks fear, trust, respect, resentment, dependence, knowledge, wealth, food, army strength, fortification, tribute and protection. The ten unordered realm pairs store affinity, grievance, war, war duration and truce. All bounded relationship variables are clamped to 0–100; affinity is -100–100. Military counts cannot become negative.

Authoritative entities are armies, not the decorative soldier meshes. Three-dimensional formations interpolate from simulated host positions. Armies plan campaigns, march, retreat and recruit. A battlefield can resolve out of view.

## Decision cadence

Real-time controllers advance world time at fixed bounded increments; the daily economic decision updates production, upkeep, recruitment, tribute and diplomatic changes. Real-time play defaults to one day per twenty seconds, with 3× and 6× speeds. An audience suspends real-time movement and a negotiated action consumes a small amount of strategic time. Pausing stops both world and player decisions.

## Dragon interventions

Demanding tribute transfers wealth but increases resentment. Pledging protection changes trust, respect and dependence. Striking a protected host or settlement immediately breaks the pledge. Aid costs hoard gold and supports reconstruction. Roars can cause retreat. Breath actions damage real army/settlement state. Damage and witnessed aggression increase awareness and grievance.

This version aggregates awareness by faction rather than simulating individual witnesses or detailed evidence chains. The atlas shows confirmed council contacts and public posture, not the authoritative coalition size or full relationship scores.

## Anti-dragon cooperation

Willingness depends on fear, resentment, knowledge, trust and dependence. Joining is probabilistic with a seeded RNG and requires both willingness and sufficient knowledge. Existing wars can obstruct membership; common threat can lead to negotiated truces. A multi-member council builds readiness gradually. A five-member council at sufficient readiness forms the Fivefold Concord and redirects all surviving hosts toward the roost. The player's proximity to several coordinated hosts produces substantially higher incoming damage than proximity to a single hostile host. Coalition formation is neither scheduled nor automatic.

This is a bounded prototype of coalition behavior; there is no independent specialized siege-unit system or coordinated council leadership yet. Intelligence is partial, but rumor events are simplified and not fully propagated.

## Testing

`npm test` runs deterministic Node tests for reproducibility, starting rivalry, tribute, protection, aid, broken promises, bounds, opposition and reconciliation. The first forced-hostility test sets extreme adversarial conditions to exercise the full coordination route; it is not by itself evidence of balanced normal play. The next test series should compare hundreds of seeded guardian, tyrant, opportunist, passive and manipulator policies on time-to-coalition, wealth, wars, treaty survival and recovery.

### Initial adversarial-policy check

A small exploratory run used seeds 1–20 for each of three direct-API policies over 40 strategic days, with interventions every fourth day. Passive worlds took no actions; the guardian pledged protection and offered aid when affordable; the tyrant repeatedly struck hosts and settlements and demanded tribute. These are deliberately exaggerated policies that omit travel and combat timing, not human-playtest outcomes.

| Policy | Mean final coalition membership | Assaults (20 runs) | Mean final hoard |
| --- | ---: | ---: | ---: |
| Passive | 0 | 0 | 110 |
| Guardian | 0 | 0 | 10 |
| Tyrant | 5 | 20 | 446 |

The result demonstrates that the threat system can discriminate between those extremes; actual difficulty, intermediate policies and the benefits of protection still require calibration.
