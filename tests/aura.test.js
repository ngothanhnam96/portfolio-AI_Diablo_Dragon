import test from "node:test";
import assert from "node:assert/strict";
import { auraEffect, auraRadius, AURAS, auraSlots, toggleAura } from "../src/core/auras.js";
import { addTelegraph, createGame, enterFloor, heroTakeHit, setAura, spawnMonster, spendSkillPoint, step } from "../src/core/world.js";
import { drawAura } from "../src/ui/aura.js";
import { recorder } from "./support/paint.js";
import { levelTo } from "./support/play.js";
import { makeItem } from "../src/core/loot.js";
import { makeRng } from "../src/core/rng.js";
import { equipItem, unequip } from "../src/core/world.js";

const DT = 1 / 60;
const run = (s, seconds) => { for (let t = 0; t < seconds; t += DT) step(s, DT, {}); };

function hero() {
  const s = createGame({ seed: 3 });
  enterFloor(s, 1);
  s.monsters = [];
  return s;
}

test("one aura at a time; the same switch turns it off", () => {
  let on = toggleAura([], { id: "kimcang", rank: 1 }, 1);
  on = toggleAura(on, { id: "tubi", rank: 1 }, 1);
  assert.deepEqual(on.map((a) => a.id), ["tubi"]);
  assert.deepEqual(toggleAura(on, { id: "tubi", rank: 1 }, 1), []);
  assert.equal(toggleAura(on, { id: "kimcang", rank: 1 }, 2).length, 2);
  assert.equal(auraSlots([]), 1);
  assert.equal(auraSlots(["hophap4"]), 2);
  assert.ok(auraRadius(5) > auraRadius(1) && auraRadius(1, ["hophap2"]) > auraRadius(1));
  for (const id of Object.keys(AURAS)) {
    const fx = auraEffect({ id, rank: 3 });
    assert.ok(fx.armorPct || fx.burn || fx.heal, id);
  }
});

test("Kim Cang hardens armour and resists being thrown", () => {
  const s = hero();
  const armor = s.hero.stats.armor;
  setAura(s, "kimcang", 1);
  assert.ok(s.hero.stats.armor > armor * 1.2);
  const thrown = (aura) => {
    const g = hero();
    if (aura) setAura(g, "kimcang", 1);
    const x = g.hero.x;
    addTelegraph(g, { shape: "circle", x: x - 0.5, y: g.hero.y, r: 2, t: 0.05, mult: 0.1, dmg: [1, 1], element: "physical", level: 1, knock: 1.5 });
    run(g, 0.2);
    return Math.abs(g.hero.x - x);
  };
  assert.ok(thrown(true) < thrown(false));
  setAura(s, "kimcang", 1);
  assert.equal(s.hero.stats.armor, armor);
});

test("Hỏa Dương burns only what stands inside its ring", () => {
  const s = hero();
  const near = spawnMonster(s, "dongtuong", s.hero.x + 1.2, s.hero.y, []);
  const far = spawnMonster(s, "dongtuong", s.hero.x + 5, s.hero.y, []);
  near.stunT = far.stunT = 99;
  setAura(s, "hoaduong", 1);
  run(s, 1.2);
  assert.ok(near.hp < near.stats.maxHp);
  assert.equal(far.hp, far.stats.maxHp);
});

test("Từ Bi mends, and death puts every aura out", () => {
  const s = hero();
  setAura(s, "tubi", 2);
  s.hero.hp = 10;
  run(s, 2);
  assert.ok(s.hero.hp > 12);
  heroTakeHit(s, 1e6, "water", 1);
  assert.ok(s.hero.dead);
  assert.deepEqual(s.hero.auras, []);
  assert.equal(s.hero.hp, 0);
});

test("each aura draws its own ring, and holds still when asked", () => {
  const paint = (id, t) => { const { ctx, text } = recorder(); drawAura(ctx, 100, 100, id, 1, 2.4, t); return text(); };
  const logs = Object.keys(AURAS).map((id) => paint(id, 0));
  assert.equal(new Set(logs).size, logs.length);
  for (const log of logs) assert.ok(!/NaN|undefined/.test(log));
  assert.equal(paint("kimcang", 0), paint("kimcang", 0));
  assert.notEqual(paint("kimcang", 0), paint("kimcang", 1));
});

test("Hộ Pháp switches auras with skill keys, and Giáng Ma releases what is on", () => {
  const s = createGame({ seed: 4, classId: "hophap" });
  levelTo(s, 8);
  s.hero.ranks = [1, 1, 1, 1];
  enterFloor(s, 1);
  s.monsters = [];
  const cast = (slot) => {
    s.hero.busy = 0;
    s.hero.cds[slot] = 0;
    s.hero.res = 100;
    step(s, DT, { cast: { slot, x: s.hero.x + 1, y: s.hero.y } });
    run(s, 0.5);
  };
  const on = () => s.hero.auras.map((a) => a.id);
  cast(0);
  assert.deepEqual(on(), ["kimcang"]);
  cast(1);
  assert.deepEqual(on(), ["hoaduong"]);
  cast(1);
  assert.deepEqual(on(), []);
  cast(2);
  s.hero.hp = 20;
  cast(3);
  assert.ok(s.hero.hp >= 20 + s.hero.stats.maxHp * 0.25, "the lotus aura heals on release");
  assert.deepEqual(on(), ["tubi"], "releasing does not switch it off");
});

test("an aura that is on grows when its skill is ranked up", () => {
  const s = createGame({ seed: 4, classId: "hophap" });
  levelTo(s, 4);
  s.hero.busy = 0;
  step(s, DT, { cast: { slot: 0, x: s.hero.x, y: s.hero.y } });
  const armor = s.hero.stats.armor;
  assert.ok(spendSkillPoint(s, 0));
  assert.equal(s.hero.auras[0].rank, 2);
  assert.ok(s.hero.stats.armor > armor);
});

test("the Hộ Pháp set widens auras and allows two; taking it off puts one out", () => {
  const s = createGame({ seed: 3, classId: "hophap" });
  enterFloor(s, 1);
  levelTo(s, 8);
  s.hero.ranks = [1, 1, 1, 1];
  const r = makeRng(5);
  const wear = (p) => {
    s.hero.inventory.push(makeItem(r, { set: "hophap", piece: p, ilvl: 8, id: `hp-${p}` }));
    assert.ok(equipItem(s, `hp-${p}`).ok, p);
  };
  wear("mu");
  wear("giap");
  assert.deepEqual(s.hero.stats.bonuses, ["hophap2"]);
  wear("gang");
  wear("hai");
  setAura(s, "kimcang", 1);
  setAura(s, "hoaduong", 1);
  assert.deepEqual(s.hero.auras.map((a) => a.id), ["kimcang", "hoaduong"]);
  unequip(s, "head");
  unequip(s, "hands");
  unequip(s, "feet");
  assert.equal(s.hero.auras.length, 1);
});
