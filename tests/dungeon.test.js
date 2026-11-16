import test from "node:test";
import assert from "node:assert/strict";
import { distances, generateFloor } from "../src/core/dungeon.js";
import { BOSS_FLOOR, FLOORS } from "../src/core/floors.js";
import { fits, flood, idx, isFloor } from "../src/core/grid.js";
import { MONSTERS } from "../src/core/monsters.js";
import { buildTown, TOWN_ROWS } from "../src/core/town.js";

const SEEDS = Array.from({ length: 25 }, (_, k) => 1000 + k * 7919);
const reachable = (map) => {
  const seen = flood(map, Math.floor(map.start.x), Math.floor(map.start.y));
  return (x, y) => seen[idx(map, Math.floor(x), Math.floor(y))] === 1;
};
const inRoom = (room, x, y) => x >= room.x && x < room.x + room.w && y >= room.y && y < room.y + room.h;

test("every floor tile on every floor is reachable from the entrance", () => {
  for (const n of [1, 2, 3, 4]) {
    for (const seed of SEEDS) {
      const map = generateFloor(seed, n);
      const seen = flood(map, Math.floor(map.start.x), Math.floor(map.start.y));
      const floorTiles = map.tiles.reduce((s, t) => s + t, 0);
      const reached = seen.reduce((s, t) => s + t, 0);
      assert.equal(reached, floorTiles, `floor ${n} seed ${seed}: ${floorTiles - reached} tiles cut off`);
    }
  }
});

test("every room and the stairs can be walked to, and the stairs are far from the entrance", () => {
  for (const n of [1, 2, 3]) {
    for (const seed of SEEDS) {
      const map = generateFloor(seed, n);
      const can = reachable(map);
      for (const room of map.rooms) assert.ok(can(room.x + room.w / 2, room.y + room.h / 2), `floor ${n} seed ${seed}: room cut off`);
      assert.ok(map.stairs, "normal floors have stairs");
      assert.ok(can(map.stairs.x, map.stairs.y), `floor ${n} seed ${seed}: stairs cut off`);
      const d = distances(map, Math.floor(map.start.x), Math.floor(map.start.y));
      assert.ok(d[idx(map, Math.floor(map.stairs.x), Math.floor(map.stairs.y))] >= 15, `floor ${n} seed ${seed}: stairs too close`);
    }
  }
});

test("the boss floor ends in a reachable arena with the dragon and no stairs", () => {
  for (const seed of SEEDS) {
    const map = generateFloor(seed, BOSS_FLOOR);
    assert.equal(map.stairs, null);
    assert.ok(map.boss);
    assert.ok(map.rooms.some((r) => r.arena && r.w >= 15 && r.h >= 13));
    assert.ok(reachable(map)(map.boss.x, map.boss.y), `seed ${seed}: arena cut off`);
    assert.ok(fits(map, map.boss.x, map.boss.y, MONSTERS.xichdiem.r * 0.9), "the dragon fits where it stands");
  }
});

test("the same seed builds the same floor; different seeds and depths differ", () => {
  const a = generateFloor(123, 2);
  const b = generateFloor(123, 2);
  assert.deepEqual(a.tiles, b.tiles);
  assert.deepEqual(a.packs, b.packs);
  assert.deepEqual(a.chests, b.chests);
  assert.notDeepEqual(a.tiles, generateFloor(124, 2).tiles);
  assert.notDeepEqual(generateFloor(123, 1).tiles, a.tiles, "each floor of a run differs");
});

test("monster packs stand on reachable floor, never in the entrance room, and respect minFloor", () => {
  for (const n of [1, 2, 3, 4]) {
    for (const seed of SEEDS.slice(0, 10)) {
      const map = generateFloor(seed, n);
      const can = reachable(map);
      const startRoom = map.rooms.find((r) => inRoom(r, map.start.x, map.start.y));
      assert.ok(map.packs.length >= 3, `floor ${n} seed ${seed}: only ${map.packs.length} packs`);
      for (const p of map.packs) {
        assert.ok(isFloor(map, Math.floor(p.x), Math.floor(p.y)) && can(p.x, p.y));
        assert.ok(!inRoom(startRoom, p.x, p.y), "no pack in the entrance room");
        assert.ok((MONSTERS[p.type].minFloor ?? 1) <= n, `${p.type} too early on floor ${n}`);
        assert.ok(p.count >= 1);
      }
      for (const c of map.chests) assert.ok(can(c.x, c.y), "chests are reachable");
    }
  }
});

test("floor data is complete and the depths get harder", () => {
  assert.equal(FLOORS.length, 4);
  for (let k = 1; k < FLOORS.length; k++) assert.ok(FLOORS[k].eliteChance >= FLOORS[k - 1].eliteChance);
  for (const f of FLOORS) {
    for (const key of ["floor", "floorAlt", "wall", "wallTop", "wallSide", "fog", "light"]) assert.match(f.theme[key], /^#[0-9a-f]{6}$/i, `${f.name}.${key}`);
    for (const [type] of f.pool) assert.ok(MONSTERS[type], type);
  }
});

test("the village map is rectangular, walled in, and its four keepers can be reached", () => {
  const w = TOWN_ROWS[0].length;
  for (const row of TOWN_ROWS) assert.equal(row.length, w);
  const town = buildTown();
  assert.deepEqual(town.npcs.map((n) => n.id).sort(), ["elder", "stash", "vendor", "well"]);
  const seen = flood(town, Math.floor(town.start.x), Math.floor(town.start.y));
  for (const n of town.npcs) assert.equal(seen[idx(town, Math.floor(n.x), Math.floor(n.y))], 1, `${n.id} reachable`);
  for (let i = 0; i < town.w; i++) {
    assert.ok(!isFloor(town, i, 0));
    assert.ok(!isFloor(town, i, town.h - 1));
  }
});
