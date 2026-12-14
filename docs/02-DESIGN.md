# 02 · Design

## Architecture

```
index.html, styles.css         page shell, HUD, panels, touch controls
src/main.js                    loop (fixed 60 Hz steps), input, HUD, panels, saving, demo/debug
src/core/  (pure, no DOM)
  rng.js         seeded mulberry32 kept as { s } inside the game state
  grid.js        tiles, circle movement against walls, line of sight, flood fill
  pathfind.js    A* (8-way, no corner cutting) plus line-of-sight smoothing
  dungeon.js     floor generator: rooms, corridors, stairs, pillars, decor, chests, packs
  floors.js      the four depths: size, pools, elite chance, palette
  town.js        the hand-drawn village and its four keepers
  classes.js     heroes, skills, resource rules, XP curve
  monsters.js    creatures, elite affixes, scaling by depth
  ai.js          monster decisions and the dragon's phase and pattern choice
  loot.js        bases, rarities, affixes, legendary powers, drops, item validator
  sets.js        set items and their bonuses
  uniques.js     the four unique items
  bosses.js      every boss: phases, attack patterns, text
  stats.js       hero stats from class, level and gear; damage and mitigation formulas
  world.js       the simulation: step(state, dt, input) and every game action
  save.js        serialise, sanitise, restore
  autoplay.js    the bot used by the tests and by ?demo
  text.js        escaping and formatting
src/ui/
  iso.js         world ↔ screen projection
  render.js      floor, ground effects, depth-sorted scene, lighting, minimap
  sprites.js     every figure and prop drawn with Canvas paths
  fx.js          particles, numbers, slashes, rings and lightning from events
  icons.js       SVG icons and portraits for the panels
  panels.js      HTML for every panel and tooltip (escaped)
  audio.js       synthesised sound effects and ambience
  storage.js     guarded localStorage
```

The simulation never touches the DOM. `step()` changes the state in place (it runs 60 times a
second) and pushes events (`dmg`, `die`, `pickup`, `level`, `phase` and so on) into
`state.events`. `main.js` drains them each frame for sound, effects, toasts and panels. All
randomness goes through `state.rng`, so the same seed and the same inputs replay the same game.
The tests rely on that.

## World units and projection

A world unit is one tile. Tile (i, j) covers `[i, i+1) × [j, j+1)`. Bodies are circles that
slide along walls one axis at a time. On screen a tile is a 64 × 32 diamond; world x runs
down-right and world y down-left. Walls are drawn only where they touch floor, as 46 px blocks.
Everything is sorted by `x + y`. Walls in front of the hero fade so the hero is never hidden.

## Dungeon generation

1. Place 9–13 non-overlapping rooms (5–10 × 5–9 tiles) with a 3-tile margin.
2. Join them with a spanning tree of two-tile L-shaped corridors, then add a few loops.
3. The entrance is the room nearest the top-left. The stairs go in the room farthest from it
   by walking distance.
4. Pillars go into big rooms only if a flood fill shows the floor stays connected.
5. Every room except the entrance gets one to three packs, weighted by the floor's pool. A
   pack's leader may be an elite with one or two affixes.
6. The boss floor reserves a 17 × 15 arena in the far corner with four braziers.

## Heroes

| Hero | Resource | Basic | 1 | 2 (lv 2) | 3 (lv 4) | 4 (lv 6) |
|------|----------|-------|---|----------|----------|----------|
| Lạc Tướng (bronze sword warden) | Chí Khí, built by hits, slowly fades | sword arc | Trảm Phong, wide arc | Lao Mình, leap strike | Trống Trận, war-drum buff | Địa Chấn, stunning quake |
| Pháp Sư Trống Đồng (drum mage) | Linh Lực, regenerates | spirit bolt | Hỏa Phù, exploding fire talisman | Sấm Sét, chain lightning | Vòng Trống, knock-back ring | Lôi Trận, thunder field |
| Xạ Thủ Nỏ Thần (crossbow keeper) | Thể Lực, fast regen | crossbow bolt | Tên Xuyên, piercing bolt | Mưa Tên, five-bolt fan | Lùi Bước, backflip with smoke | Bẫy Chông, bamboo spike trap |

Each level gives one skill point. Ranks go to 5. Each rank adds 18% damage and trims the cost.

## Combat formulas

- Hero hit: `roll(weapon min..max + flat) × skill mult × (1 + damage% + buffs)`, times the crit
  multiplier on a crit (5% base chance, 1.5× base multiplier).
- Armour: `armor / (armor + 40 + 12 × attacker level)`, capped at 70%. It stops physical hits only.
- Fire resistance caps at 75%. Lightning ignores both.
- Monsters scale per floor: HP × (1 + 0.6·k), damage × (1 + 0.38·k), level 1 + 3·k, where
  k = floor − 1. Elites: HP × 2.2, damage × 1.25, XP × 3.

## Monsters

| Creature | AI | Behaviour |
|----------|----|-----------|
| Lính Gốm (clay soldier) | melee | chases, swings after a short wind-up |
| Dơi Tro (ash bat) | swarm | fast, spreads around the hero by id |
| Rắn Hỏa (fire serpent) | ranged | keeps 3.5 tiles away, spits fire when it has line of sight |
| Đồng Tượng (bronze statue), floor 2+ | brute | slow, telegraphed ground slam |
| Pháp Sư Tro (ash priest), floor 2+ | caster | summons Ma Trơi, throws exploding fire |
| Ma Trơi (wisp) | kamikaze | rushes in and explodes |

Elite affixes: Hỏa Ngục (fire burst on death), Phong Tốc (fast), Thạch Bì (stone skin),
Hút Huyết (heals on hit), Lôi Điện (lightning pulse).

## Xích Diệm, the dragon

| Phase | HP | Patterns |
|-------|----|----------|
| 1 · Rồng Thức Giấc | above 66% | bite (cone), tail sweep (ring with knock-back), fire breath (a cone that lingers) |
| 2 · Cánh Lửa | 66–33% | adds meteor rain (five circles at and around the hero) and wisp summons; fire wings appear |
| 3 · Cơn Thịnh Nộ | below 33% | adds a fire nova; cooldowns run 35% faster and it moves 30% faster |

Every damaging pattern puts a red telegraph on the ground at least 0.5 s before it lands. Each
phase change starts with a 1.8 s invulnerable roar. The dragon sleeps until the hero comes
within 9.5 tiles.

## Loot

- Rarities: Thường (white, no affixes), Tinh Xảo (blue, 1–2), Quý (gold, 3–4), Thần Khí
  (orange, 4 plus a legendary power).
- 14 affixes, each limited to certain slots, with values that grow with item level.
- Legendary powers: Hỏa Ấn (burn), Huyết Long (heal on kill), Phong Vân (speed after a skill),
  Thần Chung (emergency shield).
- `itemProblems()` checks every rule. The tests run it on thousands of items and on saves.

## UX

- HUD: health bar with shield, resource bar, buffs, floor name, boss bar with phase, a minimap
  with the hero, exits and visible monsters, a skill bar with cooldown sweeps and costs, an XP bar.
- Panels pause the game: inventory with paper doll and stats, skills, vendor, stash, well,
  elder, pause with settings, help, death and victory.
- Tooltips compare an item with what is worn. Keyboard focus shows the same tooltip.
- Phones: a joystick on the left. On the right: attack (aims at the nearest visible monster),
  four skills, potion and use buttons. Lower resolution and fewer particles.

## Visual polish pass

- **Title scene (`src/ui/titlescene.js`):** the title and class-select screens sit on a drawn
  mountain: three ridges, a pulsing lava vein, a dull red moon and rising embers. It is a
  separate canvas that runs only on those screens, and paints one still frame when reduced
  motion is on.
- **Telegraphs:** a boss cone now charges from its root outwards with a bright front edge and a
  dashed rim; circles get a pulsing inner ring. They are still red or blue by attack type.

## Second pass

- **Victory and death cards** (`src/ui/embers.js`): golden embers rise behind the victory card, whose title glows and whose summary rows appear one after another; slow grey ash settles behind the death card. Both are seeded, so a given run always looks the same, and reduced motion hides them.

## The hero wears the gear

The figure is drawn from the equipment, not only the class (`src/ui/look.js`): the helmet, chest armour, gloves, boots, amulet and weapon each appear on it, and come off with it. The base item sets the shape (scale armour or quilted cloth, sword or axe) and the rarity sets the material: leather and iron, blue steel, gold, then dragon red with a cloak on Thần Khí armour. The inventory shows the dressed hero larger. Rings are too small to draw, and item level alone does not change the look.
