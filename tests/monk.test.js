import test from "node:test";
import assert from "node:assert/strict";
import { CLASSES } from "../src/core/classes.js";
import { castSkill, equipItem, COMBO_HOLD, createGame, enterFloor, heroTakeHit, spawnMonster, step } from "../src/core/world.js";
import { makeItem } from "../src/core/loot.js";
import { makeRng } from "../src/core/rng.js";
import { drawBell, drawPalm } from "../src/ui/aura.js";
import { recorder } from "./support/paint.js";
import { levelTo } from "./support/play.js";

const DT = 1 / 60;
const run = (s, seconds, input = {}) => { for (let t = 0; t < seconds; t += DT) step(s, DT, input); };

function monk() {
  const s = createGame({ seed: 4, classId: "votang" });
  enterFloor(s, 1);
  s.monsters = [];
  s.map.tiles.fill(1); // open floor, nothing in the way
  s.hero.x = 10;
  s.hero.y = 10;
  levelTo(s, 8);
  s.hero.ranks = [1, 1, 1, 1];
  s.hero.res = s.hero.stats.maxRes;
  return s;
}

const dummy = (s, x, y) => {
  const m = spawnMonster(s, "dongtuong", x, y, []);
  m.stunT = 99;
  m.hp = m.stats.maxHp = 100000;
  return m;
};

test("every third punch in a row strikes twice as hard; a pause starts the count again", () => {
  const s = monk();
  dummy(s, 11, 10);
  const big = [];
  const punch = () => {
    s.hero.cds.basic = 0;
    s.hero.busy = 0;
    step(s, DT, { attackAt: { x: 11, y: 10 } });
    big.push(...s.events.filter((e) => e.k === "swing").map((e) => e.big));
    s.events.length = 0;
  };
  for (let k = 0; k < 4; k++) punch();
  assert.deepEqual(big, [false, false, true, false]);
  run(s, COMBO_HOLD + 0.1);
  big.length = 0;
  for (let k = 0; k < 2; k++) punch();
  assert.deepEqual(big, [false, false]);
});

test("Khí starts empty, is earned by hitting and drains when the hero stops", () => {
  const s = createGame({ seed: 4, classId: "votang" });
  assert.equal(s.hero.res, 0);
  assert.ok(CLASSES.votang.resource.regen < 0);
});

test("Phi Cước kicks three foes, one after another, and cannot be hit on the way", () => {
  const s = monk();
  const foes = [dummy(s, 12, 10), dummy(s, 13.5, 12), dummy(s, 11.5, 13), dummy(s, 14, 9)];
  assert.ok(castSkill(s, 1, 12, 10));
  assert.equal(heroTakeHit(s, 50, "physical", 1, null), 0);
  run(s, 2);
  assert.equal(foes.filter((m) => m.hp < m.stats.maxHp).length >= 3, true);
  assert.equal(s.hero.flurry, null);
  assert.equal(s.hero.dash, null);
});

test("Kim Chung Tráo soaks damage, then fades without taking other shields with it", () => {
  const s = monk();
  const hp = s.hero.hp;
  s.hero.shield = 10; // from somewhere else
  assert.ok(castSkill(s, 2, 11, 10));
  const full = s.hero.shield;
  assert.ok(full >= 10 + Math.round(s.hero.stats.maxHp * 0.3));
  heroTakeHit(s, 20, "physical", 1, null);
  assert.equal(s.hero.hp, hp);
  assert.ok(s.hero.shield < full);
  run(s, CLASSES.votang.skills[2].duration + 0.1);
  assert.equal(s.hero.bell, null);
  assert.equal(s.hero.shield, 10);
});

test("Vạn Phật Chưởng falls after a moment and stuns what it lands on", () => {
  const s = monk();
  const m = dummy(s, 14, 10);
  m.stunT = 0;
  m.aggro = false;
  assert.ok(castSkill(s, 3, 14, 10));
  run(s, 0.3);
  assert.equal(m.hp, m.stats.maxHp, "not yet");
  run(s, 0.4);
  assert.ok(m.hp < m.stats.maxHp);
  assert.ok(m.stunT > 0);
  run(s, 0.5);
  assert.equal(s.fields.length, 0);
});

test("the bell and the palm draw finite shapes", () => {
  for (const paint of [(c) => drawBell(c, 100, 100, 1.3), (c) => drawPalm(c, 100, 100, 2.8, 0), (c) => drawPalm(c, 100, 100, 2.8, 1)]) {
    const { ctx, text } = recorder();
    paint(ctx);
    assert.doesNotMatch(text(), /NaN|undefined/);
    assert.ok(text().split(";").length > 5);
  }
});

const wear = (s, pieces) => {
  const r = makeRng(3);
  for (const p of pieces) {
    s.hero.inventory.push(makeItem(r, { set: "lahan", piece: p, ilvl: 8, id: `lahan-${p}` }));
    assert.ok(equipItem(s, `lahan-${p}`).ok, p);
  }
};

test("La Hán: Khí stops draining at two pieces, every second punch is heavy at four", () => {
  const s = monk();
  wear(s, ["mu", "ao"]);
  assert.equal(s.hero.stats.resRegen, 0);
  wear(s, ["gang", "hai"]);
  dummy(s, 11, 10);
  const big = [];
  for (let k = 0; k < 4; k++) {
    s.hero.cds.basic = 0;
    s.hero.busy = 0;
    step(s, DT, { attackAt: { x: 11, y: 10 } });
    big.push(...s.events.filter((e) => e.k === "swing").map((e) => e.big));
    s.events.length = 0;
  }
  assert.deepEqual(big, [false, true, false, true]);
});
