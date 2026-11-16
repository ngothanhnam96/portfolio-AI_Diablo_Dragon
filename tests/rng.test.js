import test from "node:test";
import assert from "node:assert/strict";
import { chance, hashSeed, int, makeRng, next, pick, shuffle, weighted } from "../src/core/rng.js";

test("the same seed gives the same sequence; different seeds differ", () => {
  const a = makeRng(42);
  const b = makeRng(42);
  const c = makeRng(43);
  const sa = Array.from({ length: 20 }, () => next(a));
  assert.deepEqual(sa, Array.from({ length: 20 }, () => next(b)));
  assert.notDeepEqual(sa, Array.from({ length: 20 }, () => next(c)));
});

test("values stay in range", () => {
  const r = makeRng(7);
  for (let k = 0; k < 5000; k++) {
    const v = next(r);
    assert.ok(v >= 0 && v < 1);
    const n = int(r, -3, 5);
    assert.ok(Number.isInteger(n) && n >= -3 && n <= 5);
  }
});

test("int reaches both ends, chance follows its probability", () => {
  const r = makeRng(9);
  const seen = new Set();
  let hits = 0;
  for (let k = 0; k < 4000; k++) {
    seen.add(int(r, 1, 4));
    if (chance(r, 0.25)) hits++;
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4]);
  assert.ok(hits > 850 && hits < 1150, `chance(0.25) hit ${hits}/4000`);
});

test("weighted never picks a zero-weight entry; shuffle is a permutation", () => {
  const r = makeRng(3);
  const list = [{ id: "a", weight: 0 }, { id: "b", weight: 1 }, { id: "c", weight: 3 }];
  for (let k = 0; k < 2000; k++) assert.notEqual(weighted(r, list).id, "a");
  const s = shuffle(r, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...s].sort(), [1, 2, 3, 4, 5, 6]);
  assert.ok(["x", "y"].includes(pick(r, ["x", "y"])));
});

test("hashSeed is stable and sensitive to every part", () => {
  assert.equal(hashSeed(1, "floor", 2), hashSeed(1, "floor", 2));
  assert.notEqual(hashSeed(1, "floor", 2), hashSeed(1, "floor", 3));
  assert.notEqual(hashSeed(1, "floor", 2), hashSeed(2, "floor", 2));
  assert.ok(Number.isInteger(hashSeed("x")) && hashSeed("x") >= 0);
});
