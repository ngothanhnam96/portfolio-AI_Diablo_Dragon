import test from "node:test";
import assert from "node:assert/strict";
import { BOSS_PATTERNS, bossPhase, choosePattern, decide } from "../src/core/ai.js";
import { MONSTERS } from "../src/core/monsters.js";
import { makeRng } from "../src/core/rng.js";

const view = (over) => ({ dist: 5, los: true, heroAlive: true, ready: true, summonReady: false, minions: 0, id: 1, ...over });

test("melee and brutes chase until in reach, then swing when ready", () => {
  for (const type of ["linhgom", "dongtuong"]) {
    const def = MONSTERS[type];
    assert.equal(decide(def, view({ dist: 6 })).type, "chase");
    assert.equal(decide(def, view({ dist: def.range - 0.1 })).type, "attack");
    assert.equal(decide(def, view({ dist: def.range - 0.1, ready: false })).type, "hold");
  }
});

test("ranged creatures keep their distance and only shoot with a clear line", () => {
  const def = MONSTERS.ranhoa;
  assert.equal(decide(def, view({ dist: 1 })).type, "kite");
  assert.equal(decide(def, view({ dist: 5 })).type, "shoot");
  assert.equal(decide(def, view({ dist: 5, los: false })).type, "chase");
  assert.equal(decide(def, view({ dist: 12 })).type, "chase");
});

test("casters summon when they can, then fight from range", () => {
  const def = MONSTERS.phapsutro;
  assert.equal(decide(def, view({ dist: 6, summonReady: true })).type, "summon");
  assert.equal(decide(def, view({ dist: 6, summonReady: true, minions: def.summon.max })).type, "shoot");
});

test("swarms surround the hero from different sides; wisps blow up on contact", () => {
  const def = MONSTERS.doitro;
  const a = decide(def, view({ dist: 2, id: 1 }));
  const b = decide(def, view({ dist: 2, id: 2 }));
  assert.equal(a.type, "surround");
  assert.notEqual(a.angle, b.angle);
  assert.equal(decide(def, view({ dist: 0.5 })).type, "attack");
  assert.equal(decide(MONSTERS.matroi, view({ dist: 0.5 })).type, "explode");
  assert.equal(decide(def, view({ heroAlive: false })).type, "idle");
});

test("the dragon's phases split at two thirds and one third of its health", () => {
  assert.equal(bossPhase(1), 1);
  assert.equal(bossPhase(0.67), 1);
  assert.equal(bossPhase(0.66), 2);
  assert.equal(bossPhase(0.34), 2);
  assert.equal(bossPhase(0.33), 3);
  assert.equal(bossPhase(0), 3);
});

test("pattern choice respects phase, distance and cooldowns", () => {
  const r = makeRng(1);
  const picks = (phase, dist, cds = {}) => {
    const seen = new Set();
    for (let k = 0; k < 400; k++) seen.add(choosePattern(r, phase, dist, cds));
    return seen;
  };
  const p1 = picks(1, 2);
  assert.ok(!p1.has("meteor") && !p1.has("summon") && !p1.has("nova"), [...p1].join());
  assert.ok(p1.has("bite") && p1.has("breath"));
  const p3 = picks(3, 2);
  for (const id of Object.keys(BOSS_PATTERNS)) assert.ok(p3.has(id), `phase 3 uses ${id}`);
  const far = picks(2, 12);
  assert.ok(!far.has("bite") && !far.has("tail") && !far.has("breath"));
  assert.ok(far.has("meteor"));
  const allCooling = Object.fromEntries(Object.keys(BOSS_PATTERNS).map((id) => [id, 1]));
  assert.equal(choosePattern(r, 3, 2, allCooling), null);
});
