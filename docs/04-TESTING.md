# 04 · Testing

`npm test` runs `node --test`: 129 tests, a few seconds, no dependencies.

| Suite | What it proves |
|-------|----------------|
| `rng.test.js` | Same seed → same sequence; ranges; `int` reaches both ends; weighted never picks weight 0; shuffle is a permutation; `hashSeed` is stable |
| `dungeon.test.js` | On floors 1–4 × 25 seeds every floor tile is reachable from the entrance; every room and the stairs can be walked to; the stairs are at least 15 steps away; the boss arena is reachable and the dragon fits; same seed → same floor; packs stand on reachable floor, never in the entrance room, and respect `minFloor`; chests are reachable; floor themes are complete; the village is rectangular and walled, and its keepers are reachable |
| `pathfind.test.js` | Paths from entrance to stairs never cross walls and end on the stairs; unreachable islands give `null`; clicks on walls snap to the nearest floor |
| `combat.test.js` | Armour formula, cap and level pierce; fire cap; lightning ignores defences; minimum 1 damage; hit rolls and crit rate; hero stats from class, level and gear; legendary powers; XP curve; skill ranks; monster depth scaling and elite affixes |
| `loot.test.js` | 4,000 random items all pass the validator (affix count by rarity, no repeats, slot rules, value ranges, powers only on Thần Khí); rarities are ordered by frequency; every base, rarity and power can appear; item level grows bases and affixes; magic find shifts rarity; the validator catches nine kinds of broken item; the dragon always drops a Thần Khí |
| `ai.test.js` | Each AI type's decisions; swarms spread to different angles; phase thresholds at ⅔ and ⅓; pattern choice respects phase, distance and cooldowns |
| `boss.test.js` | The dragon sleeps until the hero is close and is immune while asleep; phases 2 and 3 start with a roar during which it cannot be hurt; phase 3 enrages; every pattern telegraphs at least 0.3 s ahead; summons appear; stepping out of a telegraph avoids the hit; a level-10 hero in rare gear of each class beats it, seeing phase 2 then 3, and it drops a Thần Khí and opens a portal home |
| `bot.test.js` | A fresh level-1 hero of each class clears floor 1 and takes the stairs on six seeds, without dying, town trips or dodging |
| `world.test.js` | New game state; the well only opens floors already reached; melee arcs hit in front only; ranged heroes walk into range; skills gated by level, rank, resource and cooldown; every skill of every class lands on a target; monsters aggro, close in and hit; potions and their cooldown; level-ups; gear rules; vendor, stash, full bag; death costs 10% of gold and respawns in town; determinism (same seed and inputs → identical fingerprint); fog of war |
| `bosses.test.js` | Every boss is complete and warns before it acts; every creature has a full stat line; slain bosses are saved |
| `lairs.test.js` | Lairs open only after the dragon; a flood always leaves a reachable dry stone; only the real fox casts a shadow; hearts shield Mộc Tinh; root walls cut nothing off; Tro Đế takes your class and gear; each set bonus and unique works; drops and saves; a level-14 hero of each class clears every lair, Tro Đế with all three demons still alive |
| `aura.test.js` | One aura at a time (two with the set); rings, armour, burn and heal; death puts them out; Giáng Ma releases what is on |
| `monk.test.js` | The third punch is heavy and a pause resets the count; Phi Cước reaches three foes untouchable; the bell soaks damage and fades; the palm lands late and stuns; the La Hán set |
| `roster.test.js` | A new hero gets its own slot and the old one is byte-identical. Autosave touches only the active hero. A full roster (6) refuses without replacing anyone. Delete removes one hero and ids are never reused. The hero played last is listed first. Renaming changes only that hero's name (spaces tidied, cut at 16, blank = class name, unknown id does nothing). A JSON round trip restores every hero. A pre-roster single save becomes slot one and creating another keeps it. Junk (bad slots, duplicate ids, markup in ids, more than six, a dangling `last`) is cleaned. |
| `save.test.js` | A JSON round trip keeps the hero, gear, stash and floor; unknown versions and classes are rejected; junk is clamped or dropped (level, gold, potions, ranks, name, broken items, a ring on the head, floors); skills above the hero's level are reset |
| `art.test.js` | Every item icon, skill icon, portrait, the logo and the favicon are well-formed SVG; every panel and tooltip is well-formed HTML; a hostile hero name is escaped everywhere; the projection round-trips; the page has its canvas, HUD and entry script |

## Balance, measured with the bot

The bot (`src/core/autoplay.js`) sends the same inputs a player sends, but never dodges, never
goes back to town and aims perfectly. Measured on seeds 1–4 for each class:

| Measure | Result |
|---------|--------|
| Floor 1, fresh level-1 hero | cleared by every class on every seed in 55–95 s, reaching level 3 |
| Floors 1 → 4 in one go, no town trips | reaches the dragon in most runs at level 6–7 and usually dies there; won 1 of 12 |
| The dragon, level 10 in a full set of Quý gear | won by every class on every seed in 65–90 s |
| Tro Đế with all three demons alive, level 14 and 16 in Quý gear | the bot won 5 of 5 seeds with each class, so it is not a hard fight for a geared hero who drinks potions; needs playtesting by a person |

With the two newer heroes (5 seeds each, lair runs in Quý gear at level 12–14) the bot beat
every boss with Hộ Pháp and Võ Tăng, in times close to the other three. The one weak result
was Pháp Sư against Mộc Tinh (21–23 of 30 at levels 12 and 14): the surviving heart sat behind
the trunk, which stopped every bolt. With bolts passing a shielded boss it wins 30 of 30.

So a player who goes back to town for potions and gear and steps out of the red circles should
reach the dragon around level 8–10. Real players have not tested this yet.

## Browser check

Headless Chrome over the DevTools protocol, at 1280 × 800 and at 390 × 844 with touch
emulation:

| Step | Result |
|------|--------|
| Title → class select → start with a name containing `<b>` | ✅ name shown as text |
| Village: keepers, labels, lanterns, campfire, minimap | ✅ |
| The well panel → floor 1; keyboard walking; fog of war | ✅ |
| Holding the mouse on a monster attacks it and moves on to the next one under the cursor | ✅ |
| Inventory, skills, vendor with tooltip, back to town with T | ✅ |
| Dragon floor: wake banner, boss bar, phase 2 and 3 banners, telegraphs | ✅ |
| Phone 390 × 844: class cards stack, no horizontal scroll, joystick and buttons, panels | ✅ |
| Console errors | none |

## Bugs found while testing

| Bug | Fix |
|-----|-----|
| The bot (and a player) got stuck on wall corners: a straight line was clear for a point but not for the hero's body | Direct moves use a width-aware line check; a stuck hero falls back to A* |
| Ranged shots hit a wall corner although line of sight said the way was clear | Ranged attacks need a clear line wide enough for the projectile |
| The skill-point badge showed with no points (CSS `display` beat `hidden`) | `[hidden] { display: none !important }` |
| Lùi Bước put its smoke burst where the hero landed, not where it left | The burst now stays at the starting point, as the skill text says |
| On phones the floor name sat on top of the health bars | Moved below them and left-aligned |
