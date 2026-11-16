import test from "node:test";
import assert from "node:assert/strict";
import { CLASSES, MAX_LEVEL, rankMult, skillCost, xpToNext } from "../src/core/classes.js";
import { makeItem } from "../src/core/loot.js";
import { floorScale, monsterStats, MONSTERS } from "../src/core/monsters.js";
import { makeRng } from "../src/core/rng.js";
import { ARMOR_CAP, armorReduction, dps, heroStats, mitigate, rollHeroHit, rollMonsterHit } from "../src/core/stats.js";

const hero = (classId, level = 1, equip = {}) => ({ classId, level, equip });

test("armour reduction follows armor / (armor + 40 + 12·level) and is capped", () => {
  assert.equal(armorReduction(0, 1), 0);
  assert.equal(armorReduction(52, 1), 0.5);
  assert.ok(Math.abs(armorReduction(20, 3) - 20 / 96) < 1e-12);
  assert.equal(armorReduction(1e6, 1), ARMOR_CAP);
  assert.ok(armorReduction(50, 10) < armorReduction(50, 1), "stronger attackers punch through");
});

test("mitigation: armour stops physical hits, fire resistance stops fire, lightning ignores both", () => {
  const target = { armor: 52, fireRes: 50 };
  assert.equal(mitigate(100, "physical", target, 1), 50);
  assert.equal(mitigate(100, "fire", target, 1), 50);
  assert.equal(mitigate(100, "fire", { armor: 0, fireRes: 500 }, 1), 25, "fire resistance caps at 75%");
  assert.equal(mitigate(100, "lightning", target, 1), 100);
  assert.equal(mitigate(0.2, "physical", target, 1), 1, "every hit does at least 1");
});

test("hero hits stay inside the weapon roll and crits multiply", () => {
  const r = makeRng(5);
  const stats = { dmgMin: 10, dmgMax: 20, dmgPct: 0.5, critChance: 0.3, critMult: 2 };
  let crits = 0;
  for (let k = 0; k < 3000; k++) {
    const hit = rollHeroHit(r, stats, 2, 0.5);
    const lo = 10 * 2 * 2;
    const hi = 20 * 2 * 2 * (hit.crit ? 2 : 1);
    assert.ok(hit.amount >= (hit.crit ? lo * 2 : lo) - 1e-9 && hit.amount <= hi + 1e-9, `hit ${hit.amount}`);
    if (hit.crit) crits++;
  }
  assert.ok(crits > 750 && crits < 1050, `crit rate ${crits}/3000`);
  for (let k = 0; k < 200; k++) {
    const v = rollMonsterHit(r, [4, 7], 1.5);
    assert.ok(v >= 6 && v <= 10.5);
  }
});

test("hero stats come from class, level and gear", () => {
  for (const id of Object.keys(CLASSES)) {
    const base = heroStats(hero(id));
    const cls = CLASSES[id];
    assert.equal(base.maxHp, cls.base.hp);
    assert.equal(base.armor, cls.base.armor);
    assert.deepEqual([base.dmgMin, base.dmgMax], [2, 4], "unarmed");
    const l5 = heroStats(hero(id, 5));
    assert.equal(l5.maxHp, cls.base.hp + 4 * cls.base.hpLvl);
    assert.ok(Math.abs(l5.dmgPct - 0.2) < 1e-12, "+5% damage per level");
  }
  const r = makeRng(1);
  const sword = makeItem(r, { ilvl: 1, rarity: "thuong", base: "kiem" });
  const ring = { ...makeItem(r, { ilvl: 1, rarity: "thuong", base: "nhan" }), affixes: [{ id: "flatDmg", v: 3 }, { id: "crit", v: 5 }] };
  const boots = { ...makeItem(r, { ilvl: 1, rarity: "thuong", base: "giay" }), affixes: [{ id: "speed", v: 10 }, { id: "fireRes", v: 14 }] };
  const s = heroStats(hero("lactuong", 1, { weapon: sword, ring1: ring, feet: boots }));
  assert.deepEqual([s.dmgMin, s.dmgMax], [sword.dmg[0] + 3, sword.dmg[1] + 3]);
  assert.ok(Math.abs(s.critChance - 0.1) < 1e-12);
  assert.ok(Math.abs(s.speed - CLASSES.lactuong.base.speed * 1.1) < 1e-12);
  assert.equal(s.fireRes, 14);
  assert.equal(s.armor, CLASSES.lactuong.base.armor + boots.armor);
  assert.ok(dps(s) > dps(heroStats(hero("lactuong"))));
});

test("legendary powers show up in the stats", () => {
  const r = makeRng(2);
  const amulet = makeItem(r, { ilvl: 8, rarity: "than", base: "bua" });
  assert.deepEqual(heroStats(hero("phapsu", 8, { amulet })).powers, [amulet.power]);
});

test("experience needed rises every level; ranks raise damage and trim cost", () => {
  for (let l = 1; l < MAX_LEVEL; l++) assert.ok(xpToNext(l + 1) > xpToNext(l));
  assert.equal(rankMult(1), 1);
  assert.ok(rankMult(5) > rankMult(4));
  const sk = CLASSES.lactuong.skills[3];
  assert.equal(skillCost(sk, 1), sk.cost);
  assert.ok(skillCost(sk, 5) < sk.cost);
});

test("monsters grow with depth; elites are tougher and worth more", () => {
  for (const type of Object.keys(MONSTERS)) {
    const a = monsterStats(type, 1);
    const b = monsterStats(type, 3);
    assert.ok(b.maxHp > a.maxHp && b.dmg[1] > a.dmg[1] && b.xp > a.xp, type);
    const e = monsterStats(type, 1, ["thachbi"]);
    assert.ok(e.maxHp >= a.maxHp * 2.2 * 1.5 - 1 && e.armor >= a.armor + 25 && e.xp === a.xp * 3, type);
    assert.ok(monsterStats(type, 1, ["phongtoc"]).speed > a.speed);
  }
  assert.equal(floorScale(1).hp, 1);
  assert.ok(floorScale(4).level > floorScale(1).level);
});
