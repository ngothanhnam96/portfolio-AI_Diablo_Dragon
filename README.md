<p align="center">
  <img src="docs/banner.svg" alt="Long Mạch" width="100%">
</p>

<p align="center">
  <b>An isometric action RPG with generated dungeons, random loot and a three-phase dragon fight. Drawn entirely in code.</b>
</p>

<p align="center">
  <img alt="dependencies" src="https://img.shields.io/badge/dependencies-0-3f9a2f?style=flat-square"> <img alt="tests" src="https://img.shields.io/badge/tests-129%20passing-3f9a2f?style=flat-square"> <img alt="floors" src="https://img.shields.io/badge/floors-4%20%2B%20bosses-d83a2a?style=flat-square"> <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES%20modules-f6c445?style=flat-square">
</p>

<p align="center">
  <img src="docs/screens/boss5.png" alt="Fighting Ngư Tinh, the sea-fish demon, in the drowned temple" width="88%">
</p>

An isometric action RPG you play in the browser. Xích Diệm, the fire dragon that guarded the
land's dragon vein, has been swallowed by black ash. Pick a hero in the village of Làng Đá Ong,
go down four generated floors under the mountain, fight packs of monsters and elites, collect
loot with random properties, and free the dragon in a three-phase boss fight.

Zero dependencies, no build step, no image files. The world, the heroes, every creature and
the dragon are drawn in code on a canvas, the icons are SVG, and the sound is synthesised with
WebAudio. The world, names and art are original; the game draws on Vietnamese myth (bronze-drum
warriors, the magic crossbow, river dragons).

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screens/title.png" alt="Title screen"><br><b>Title screen</b><br><sub>Pick a hero and go down the mountain.</sub></td>
    <td width="50%"><img src="docs/screens/town.png" alt="Làng Đá Ong"><br><b>Làng Đá Ong</b><br><sub>The village: a smith, a stash and the dragon-vein well.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/dungeon.png" alt="Generated floors"><br><b>Generated floors</b><br><sub>Isometric dungeons with packs, elites and loot.</sub></td>
    <td width="50%"><img src="docs/screens/boss4.png" alt="Boss fight"><br><b>Boss fight</b><br><sub>Bosses with their own arenas and health bars.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/boss5.png" alt="Ngư Tinh"><br><b>Ngư Tinh</b><br><sub>A sea-fish demon in a flooded temple.</sub></td>
    <td width="50%"><img src="docs/screens/boss7.png" alt="Mộc Tinh"><br><b>Mộc Tinh</b><br><sub>A thousand-year tree demon that summons sapling minions.</sub></td>
  </tr>
</table>

## The heroes

| Hero | Plays as | Skills |
|------|----------|--------|
| ⚔ Lạc Tướng, bronze sword warden | Melee. Builds Chí Khí by landing hits | Trảm Phong (wide arc), Lao Mình (leap strike), Trống Trận (war drum), Địa Chấn (stunning quake) |
| 🥁 Pháp Sư Trống Đồng, drum mage | Caster. Linh Lực regenerates | Hỏa Phù (exploding talisman), Sấm Sét (chain lightning), Vòng Trống (knock-back ring), Lôi Trận (thunder field) |
| 🏹 Xạ Thủ Nỏ Thần, crossbow keeper | Ranged. Fast-regenerating Thể Lực | Tên Xuyên (piercing bolt), Mưa Tên (five-bolt fan), Lùi Bước (backflip), Bẫy Chông (spike trap) |

Skills unlock at levels 1, 2, 4 and 6. Every level gives a skill point, and each skill goes to
rank 5.

| Hero | Plays as | Skills |
|------|----------|--------|
| 🛡 Hộ Pháp, keeper of auras | Melee, tough. Tín Tâm refills slowly | Kim Cang (armour aura), Hỏa Dương (fire aura), Từ Bi (healing aura), Giáng Ma (slam that releases the aura) |
| 👊 Võ Tăng, mountain monk | Melee, fast. Khí builds on hits and drains at rest | Thiết Côn (staff sweep), Phi Cước (flying kicks), Kim Chung Tráo (golden bell), Vạn Phật Chưởng (giant palm) |

An aura is a ring of light at the hero's feet, drawn at its true reach. See
[07-HEROES](docs/07-HEROES.md).

## Features

- **Isometric 2.5D view:** depth-sorted walls, pillars and figures; walls in front of the hero
  fade out; torchlight and darkness; fog of war; a minimap (M makes it bigger).
- **Generated floors:** seeded rooms and corridors with stairs at the far end, pillars, torches,
  rubble and chests. The tests check every tile can be reached on every floor.
- **Monsters with their own AI:** clay soldiers, swarming ash bats, fire serpents that keep their
  distance, bronze statues with a telegraphed slam, ash priests that summon wisps, and wisps
  that explode. Elites carry one or two of five affixes.
- **Xích Diệm, the dragon:** sleeps until you come close, then fights in three phases:
  - bite, tail sweep and fire breath;
  - fire wings, meteor rain and summoned wisps;
  - a fire nova and an enraged tempo.
  Every hit is telegraphed on the ground first, so it can be dodged.
- **Loot:** four rarities (Thường, Tinh Xảo, Quý, Thần Khí), 14 affixes with slot rules, four
  legendary powers, eight equipment slots, tooltips that compare with what you wear. The hero
  shows the gear they wear.
- **Tam Tinh, the expansion:** after the dragon, three demons of the old tales wake: Ngư Tinh
  floods the arena, Hồ Tinh hides among copies that cast no shadow, Mộc Tinh grows root walls
  around its hearts. Behind them sits Tro Đế, who first fights as your own shadow. Six item
  sets and four unique items come from them. See [06-DLC](docs/06-DLC.md).
- **The village:** the smithy sells gear and potions and buys your loot; the family chest keeps
  items; the dragon-vein well takes you to any floor you have reached; the elder tells the story.
- **Controls:**
  - mouse: click to move or attack, hold to keep going, right click for a skill;
  - keyboard: WASD to walk, 1–4 for skills, Q for a potion, E to interact, T to go home,
    I and K for panels;
  - phone: a virtual joystick and skill buttons.
- **Saving:** automatic saves to localStorage; broken or edited saves are cleaned, not trusted.
- **Heroes:** up to six, each with a save of their own. A new hero is added beside the old ones, never over them; the title screen lists them (last played first) and the pencil renames one (Enter saves, Esc cancels, blank goes back to the class name) and deleting one asks twice. A save from before this is adopted as the first hero.
- **Demo mode:** `?demo` lets a bot play by itself, for a booth or a screen recording.

## Run it

```bash
npm start    # http://127.0.0.1:5173
npm test     # 129 tests, a few seconds, no dependencies
```

## What the tests prove

- **Floors are always playable:** on four depths × 25 seeds every floor tile, every room and the
  stairs can be reached, and the dragon's arena is reachable.
- **Same seed, same game:** a run replayed with the same seed and inputs ends in the same state.
- **Floor 1 can be cleared** by a fresh level-1 hero of each class on six seeds, by a bot that
  never dodges or goes home.
- **The dragon can be beaten** by a level-10 hero in rare gear of each class, going through
  phase 2 then phase 3. Every pattern is telegraphed, and stepping out avoids it.
- **Loot follows its rules:** 4,000 random items all pass the validator, which also catches
  nine kinds of broken item.
- **Combat formulas:** armour, fire resistance, crits, gear and level scaling.
- **Saves:** they survive a round trip; junk saves are cleaned or rejected.
- **Markup:** every icon and panel is well-formed, and a hostile hero name is escaped
  everywhere.

## Docs

| | |
|---|---|
| [01-SPEC](docs/01-SPEC.md) | Goal, game loop, requirements |
| [02-DESIGN](docs/02-DESIGN.md) | Architecture, generation, heroes, formulas, monsters, the dragon, loot, UX |
| [03-TASKS](docs/03-TASKS.md) | What was built, what comes next |
| [04-TESTING](docs/04-TESTING.md) | Test suites, balance measured with the bot, the browser check |
| [05-DEPLOY](docs/05-DEPLOY.md) | GitHub Pages, URL options |
| [06-DLC](docs/06-DLC.md) | The expansion: lairs, bosses, set and unique items |
| [Script.md](Script.md) | A script for presenting the game |

## Licence

Boost Software License 1.0 — see [LICENSE](LICENSE).
