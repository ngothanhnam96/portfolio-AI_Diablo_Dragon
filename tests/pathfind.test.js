import test from "node:test";
import assert from "node:assert/strict";
import { generateFloor } from "../src/core/dungeon.js";
import { floorAt, lineClear } from "../src/core/grid.js";
import { findPath, nearestFloor } from "../src/core/pathfind.js";

test("paths from the entrance reach the stairs without crossing walls", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const map = generateFloor(seed, 1);
    const path = findPath(map, map.start, map.stairs, 10000);
    assert.ok(path && path.length, `seed ${seed}: no path`);
    let prev = map.start;
    for (const p of path) {
      assert.ok(floorAt(map, p.x, p.y), "waypoint on floor");
      assert.ok(lineClear(map, prev.x, prev.y, p.x, p.y), "segment clear of walls");
      prev = p;
    }
    const last = path[path.length - 1];
    assert.ok(Math.hypot(last.x - map.stairs.x, last.y - map.stairs.y) < 0.01);
  }
});

test("a path to a wall ends on the nearest floor; an unreachable island gives null", () => {
  // Two islands: tiles (1,1)-(2,1) and (4,1)-(5,1).
  const map = { w: 7, h: 3, tiles: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0] };
  assert.equal(findPath(map, { x: 1.5, y: 1.5 }, { x: 4.5, y: 1.5 }), null);
  const p = findPath(map, { x: 1.5, y: 1.5 }, { x: 3.2, y: 1.5 });
  assert.ok(p && floorAt(map, p[p.length - 1].x, p[p.length - 1].y));
  assert.deepEqual(nearestFloor(map, 3.2, 1.5), { i: 2, j: 1 });
});
