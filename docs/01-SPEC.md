# 01 · Spec

## Goal

An isometric hack-and-slash action RPG that runs in the browser with nothing to install. It
should feel like a complete vertical slice: pick a hero, gear up in a village, fight down
through generated dungeon floors, and beat a dragon boss with phases.

The world is original and drawn from Vietnamese myth. Xích Diệm, a river dragon that guarded
the land's dragon vein (Long Mạch), has been swallowed by black ash. Heroes from the village of
Làng Đá Ong go down through four floors under the mountain to free it.

## Game loop

1. On the title screen, pick one of up to six saved heroes, or make a new one. A new hero never replaces an old one; rename a hero with the pencil, or delete (with a confirm step) to free a slot.
2. Pick one of three heroes and type a name.
3. In the village, talk to the elder, buy potions or gear at the smithy, store items in the
   chest, then use the Giếng Long Mạch well to go down.
4. On each floor, explore through the fog, fight packs of monsters and elites, open chests,
   pick up loot and gain levels. The stairs lead down; the blue portal and the T key lead
   home.
5. Floor 4 ends in the dragon's arena. Xích Diệm fights in three phases.
6. Dying sends you back to the village and costs a tenth of the gold you carry. The hero,
   gear, stash and deepest floor are kept.

## Requirements

| # | Requirement |
|---|-------------|
| R1 | Isometric 2.5D view drawn in code (Canvas 2D), with depth-sorted walls and figures, fog of war, torchlight and a minimap |
| R2 | Click to move and attack, WASD or arrows to walk, skills on 1–4 and right click |
| R3 | At least two original hero classes with four skills each, a resource, cooldowns, ranks and skill points |
| R4 | Seeded procedural floors: every tile, room and the stairs reachable; same seed, same floor |
| R5 | Monsters with distinct AI (melee, swarm, ranged, brute, caster, kamikaze) and elite affixes |
| R6 | A dragon boss with three phases and telegraphed attacks that can be dodged |
| R7 | Loot in four rarities with random affixes, slot rules and legendary powers; inventory, eight equipment slots, gold, potions |
| R8 | A village hub with a vendor, a stash, a floor-select well and an elder |
| R9 | Save and load through localStorage; broken or edited saves are cleaned, never trusted |
| R10 | Pause, settings, keyboard-accessible menus |
| R11 | Phones: virtual joystick and skill buttons, lower-fidelity rendering |
| R12 | Game rules in pure modules, tested deterministically; a bot that can clear floor 1 |
| R13 | No dependencies, no build step, no image files; sound synthesised with WebAudio |

## Out of scope for this slice

- Multiplayer and online trading.
- Harder difficulty tiers.
- Crafting and sockets.

The expansion added after the first slice (more bosses, set and unique items) is described in
[06-DLC](06-DLC.md).
