import test from "node:test";
import assert from "node:assert/strict";
import {
  AFFIXES, affixRange, affixText, BASES, itemProblems, itemValue, makeItem, POWERS, RARITIES, rarityById, rollDrops, rollRarity,
} from "../src/core/loot.js";
import { makeRng } from "../src/core/rng.js";

test("thousands of random items all follow the affix rules", () => {
  const r = makeRng(77);
  const counts = {};
  for (let k = 0; k < 4000; k++) {
    const item = makeItem(r, { ilvl: 1 + (k % 15), magicFind: (k % 4) * 0.5 });
    assert.deepEqual(itemProblems(item), [], JSON.stringify(item));
    counts[item.rarity] = (counts[item.rarity] ?? 0) + 1;
    const rar = rarityById(item.rarity);
    const allowed = AFFIXES.filter((a) => a.slots.includes(item.slot)).length;
    assert.ok(item.affixes.length >= Math.min(rar.affixes[0], allowed) && item.affixes.length <= rar.affixes[1]);
    assert.equal(new Set(item.affixes.map((a) => a.id)).size, item.affixes.length, "no repeated affix");
    assert.equal(Boolean(item.power), item.rarity === "than", "only Thần Khí carry a power");
    assert.ok(item.value > 0 && item.req >= 1 && item.req <= item.ilvl);
  }
  for (const r2 of RARITIES) assert.ok(counts[r2.id] > 0, `${r2.id} never rolled`);
  assert.ok(counts.thuong > counts.tinh && counts.tinh > counts.quy && counts.quy > counts.than, JSON.stringify(counts));
});

test("every rarity can be forced, and every base and power can appear", () => {
  const r = makeRng(3);
  for (const rar of RARITIES) for (const b of BASES) assert.deepEqual(itemProblems(makeItem(r, { ilvl: 6, rarity: rar.id, base: b.id })), []);
  const powers = new Set();
  for (let k = 0; k < 300; k++) powers.add(makeItem(r, { ilvl: 5, rarity: "than" }).power);
  assert.deepEqual([...powers].sort(), POWERS.map((p) => p.id).sort());
});

test("higher item level rolls bigger bases and bigger affixes", () => {
  const r = makeRng(4);
  const lo = makeItem(r, { ilvl: 1, rarity: "thuong", base: "kiem" });
  const hi = makeItem(r, { ilvl: 12, rarity: "thuong", base: "kiem" });
  assert.ok(hi.dmg[0] > lo.dmg[0] && hi.dmg[1] > lo.dmg[1]);
  for (const a of AFFIXES) {
    const [min1, max1] = affixRange(a, 1);
    const [min12, max12] = affixRange(a, 12);
    assert.ok(min1 <= max1 && min12 >= min1 && max12 >= max1, a.id);
  }
  assert.ok(itemValue({ ...hi, rarity: "quy" }) > itemValue(lo));
});

test("magic find shifts drops toward better rarities", () => {
  const share = (mf) => {
    const r = makeRng(11);
    let good = 0;
    for (let k = 0; k < 4000; k++) if (rollRarity(r, mf).id !== "thuong") good++;
    return good;
  };
  assert.ok(share(2) > share(0) * 1.4);
});

test("the validator catches broken items", () => {
  const r = makeRng(5);
  const good = makeItem(r, { ilvl: 5, rarity: "quy", base: "mu" });
  const broken = [
    { ...good, affixes: [good.affixes[0], good.affixes[0], good.affixes[1]] },
    { ...good, affixes: [...good.affixes.slice(0, 2), { id: "speed", v: 5 }] },
    { ...good, affixes: good.affixes.map((a, k) => (k === 0 ? { ...a, v: 9999 } : a)) },
    { ...good, affixes: [] },
    { ...good, rarity: "huyenthoai" },
    { ...good, base: "nope" },
    { ...good, slot: "feet" },
    { ...good, power: "hoaan" },
    { ...good, rarity: "than", affixes: [...good.affixes, ...good.affixes].slice(0, 4) },
  ];
  for (const item of broken) assert.ok(itemProblems(item).length > 0, JSON.stringify(item));
});

test("affix text fills in the value", () => {
  assert.equal(affixText({ id: "fireRes", v: 12 }), "+12% kháng lửa");
  assert.equal(affixText({ id: "nope", v: 1 }), "");
});

test("drops: the dragon always leaves a Thần Khí, elites always drop, common foes sometimes", () => {
  const r = makeRng(8);
  const boss = rollDrops(r, { level: 10, boss: true, gold: [100, 200] });
  assert.ok(boss.items.some((i) => i.rarity === "than") && boss.gold >= 100);
  for (let k = 0; k < 50; k++) assert.ok(rollDrops(r, { level: 3, elite: true, gold: [3, 9] }).items.length >= 1);
  let items = 0;
  for (let k = 0; k < 2000; k++) items += rollDrops(r, { level: 2, gold: [1, 4] }).items.length;
  assert.ok(items > 150 && items < 400, `common drops ${items}/2000`);
});
